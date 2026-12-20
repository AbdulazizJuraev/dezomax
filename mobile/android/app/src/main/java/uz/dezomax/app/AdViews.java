package uz.dezomax.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.coordinatorlayout.widget.CoordinatorLayout;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.yandex.mobile.ads.banner.BannerAdEventListener;
import com.yandex.mobile.ads.banner.BannerAdSize;
import com.yandex.mobile.ads.banner.BannerAdView;
import com.yandex.mobile.ads.common.AdBindingResult;
import com.yandex.mobile.ads.common.AdRequest;
import com.yandex.mobile.ads.common.AdRequestError;
import com.yandex.mobile.ads.common.ImpressionData;
import com.yandex.mobile.ads.feed.FeedAd;
import com.yandex.mobile.ads.feed.FeedAdAdapter;
import com.yandex.mobile.ads.feed.FeedAdAppearance;
import com.yandex.mobile.ads.feed.FeedAdLoadListener;
import com.yandex.mobile.ads.nativeads.MediaView;
import com.yandex.mobile.ads.nativeads.NativeAd;
import com.yandex.mobile.ads.nativeads.NativeAdLoadListener;
import com.yandex.mobile.ads.nativeads.NativeAdLoader;
import com.yandex.mobile.ads.nativeads.NativeAdView;
import com.yandex.mobile.ads.nativeads.NativeAdViewBinder;
import com.yandex.mobile.ads.nativeads.Rating;

import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

/* Sahifa ichidagi reklama ko'rinishlari (js/ads.js boshqaradi).
   Banner — WebView ostida alohida qator: sahifani yopmaydi, WebView shuncha qisqaradi.
   Nativ va lenta — sahifada qoldirilgan bo'sh joy ustida turadi va sahifa bilan birga suriladi.
   Ularning tashqi qutisi (AdHost) yuqori menyu bilan pastki panel orasi bilan cheklangan — reklama ularni yopmaydi. */
class AdViews {

    interface Result {
        void ok(int cssHeight);
        void fail(String why);
    }

    private final Activity activity;
    private final WebView web;
    private final float density;

    private FrameLayout bannerBox;
    private BannerAdView banner;
    private String bannerUnit = "";
    private boolean bannerReady = false, bannerAllowed = true;
    private int bannerAbove = 0;   // >0: banner sahifa ustida, pastdan shuncha balandda (pastki menyu tepasida); 0: sahifa ostida
    private int navInset = 0;

    private static class Slot {
        AdHost host;
        View ad;
        RecyclerView feed;
        float docY, x;          // sahifa boshidan, CSS px
        int width, height;      // haqiqiy px
        boolean visible = true;
    }

    private final Map<String, Slot> slots = new HashMap<>();
    private float cssScale;
    private int safeTop = 0, safeBottom = 0;   // haqiqiy px

    AdViews(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        this.density = activity.getResources().getDisplayMetrics().density;
        this.cssScale = density;
        web.setOnScrollChangeListener((v, sx, sy, ox, oy) -> position());
        web.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> v.post(this::position));
    }

    private int dp(float v) { return Math.round(v * density); }

    private ViewGroup parent() { return (ViewGroup) web.getParent(); }

    private ViewGroup.MarginLayoutParams params(int width, int height, int gravity) {
        if (parent() instanceof CoordinatorLayout) {
            CoordinatorLayout.LayoutParams lp = new CoordinatorLayout.LayoutParams(width, height);
            lp.gravity = gravity;
            return lp;
        }
        return new FrameLayout.LayoutParams(width, height, gravity);
    }

    /* ---------- Banner (pastki menyu tepasida yoki sahifa ostida) ---------- */

    private int cssToPx(float css, float viewportCss) {
        if (viewportCss > 0 && web.getWidth() > 0) cssScale = web.getWidth() / viewportCss;
        return Math.max(0, Math.round(css * cssScale));
    }

    void banner(String unit, float above, float viewportCss, Result result) {
        bannerAbove = cssToPx(above, viewportCss);
        if (unit == null || unit.isEmpty()) { destroyBanner(); result.ok(0); return; }
        if (unit.equals(bannerUnit) && banner != null) { applyBanner(); result.ok(bannerReady ? Math.round(bannerBox.getHeight() / density) : 0); return; }
        destroyBanner();
        bannerUnit = unit;
        bannerBox = new FrameLayout(activity);
        bannerBox.setVisibility(View.INVISIBLE);
        banner = new BannerAdView(activity);
        int widthDp = Math.round(parent().getWidth() / density);
        // ingichka banner (ko'pi bilan 320x50 dp): sticky o'lcham ~100 dp bo'lib, pastki menyuni tepaga surib yuborardi
        banner.setAdSize(BannerAdSize.inline(activity, Math.min(320, widthDp), 50));
        bannerBox.addView(banner, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER_HORIZONTAL | Gravity.TOP));
        parent().addView(bannerBox, params(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));
        final BannerAdView current = banner;
        final boolean[] answered = { false };
        banner.setBannerAdEventListener(new BannerAdEventListener() {
            @Override public void onAdLoaded() {
                if (current != banner) return;
                bannerReady = true;
                WindowInsetsCompat in = ViewCompat.getRootWindowInsets(activity.getWindow().getDecorView());
                navInset = in == null ? 0 : in.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom;
                bannerBox.post(() -> {
                    applyBanner();
                    if (!answered[0]) { answered[0] = true; result.ok(Math.round((current.getAdSize() == null ? 50 : current.getAdSize().getHeight()))); }
                });
            }
            @Override public void onAdFailedToLoad(@NonNull AdRequestError e) {
                if (!answered[0]) { answered[0] = true; result.fail(e.getDescription()); }
                if (current == banner && !bannerReady) destroyBanner();
            }
            @Override public void onAdClicked() {}
            @Override public void onImpression(@Nullable ImpressionData d) {}
        });
        banner.loadAd(new AdRequest.Builder(unit).build());
    }

    /* video katta ekranda — banner vaqtincha yashiriladi */
    void bannerVisible(boolean on, float above, float viewportCss) {
        int px = cssToPx(above, viewportCss);
        if (bannerAllowed == on && bannerAbove == px) return;
        bannerAllowed = on;
        bannerAbove = px;
        applyBanner();
    }

    private void applyBanner() {
        boolean show = bannerBox != null && bannerReady && bannerAllowed;
        boolean floating = bannerAbove > 0;
        if (bannerBox != null) {
            // ustida turganda atrofi shaffof va bosishlar sahifaga o'tadi; ostida turganda to'liq qora qator
            bannerBox.setBackgroundColor(floating ? Color.TRANSPARENT : Color.parseColor("#07080c"));
            bannerBox.setPadding(0, 0, 0, floating ? 0 : navInset);
            ViewGroup.MarginLayoutParams at = params(floating ? ViewGroup.LayoutParams.WRAP_CONTENT : ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
            at.bottomMargin = floating ? bannerAbove : 0;
            bannerBox.setLayoutParams(at);
            bannerBox.setVisibility(show ? View.VISIBLE : View.GONE);
        }
        ViewGroup.LayoutParams lp = web.getLayoutParams();
        if (lp instanceof ViewGroup.MarginLayoutParams) {
            ViewGroup.MarginLayoutParams m = (ViewGroup.MarginLayoutParams) lp;
            int bottom = show && !floating ? bannerBox.getHeight() : 0;
            if (show && !floating && bottom == 0) {
                bannerBox.measure(View.MeasureSpec.makeMeasureSpec(parent().getWidth(), View.MeasureSpec.EXACTLY),
                    View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
                bottom = bannerBox.getMeasuredHeight();
            }
            if (m.bottomMargin != bottom) { m.bottomMargin = bottom; web.setLayoutParams(m); }
        }
    }

    void destroyBanner() {
        if (banner != null) { try { banner.destroy(); } catch (Exception ignored) {} }
        if (bannerBox != null) parent().removeView(bannerBox);
        banner = null;
        bannerBox = null;
        bannerUnit = "";
        bannerReady = false;
        applyBanner();
    }

    /* ---------- Nativ va lenta (sahifa ichida) ---------- */

    void insets(float cssTop, float cssBottom) {
        safeTop = Math.round(cssTop * cssScale);
        safeBottom = Math.round(cssBottom * cssScale);
    }

    void inline(String key, String type, String unit, float x, float y, float w, float h, float viewportCss, Result result) {
        if (viewportCss > 0 && web.getWidth() > 0) cssScale = web.getWidth() / viewportCss;
        remove(key);
        Slot slot = new Slot();
        slot.x = x;
        slot.docY = y;
        slot.width = Math.round(w * cssScale);
        slot.height = Math.round(h * cssScale);
        slots.put(key, slot);
        if ("feed".equals(type)) loadFeed(key, slot, unit, result);
        else loadNative(key, slot, unit, result);
    }

    private void loadNative(String key, Slot slot, String unit, Result result) {
        NativeAdLoader loader = new NativeAdLoader(activity);
        loader.loadAd(new AdRequest.Builder(unit).build(), new NativeAdLoadListener() {
            @Override public void onAdLoaded(@NonNull NativeAd ad) {
                if (slots.get(key) != slot) { result.fail("gone"); return; }
                Card card = new Card(activity);
                AdBindingResult bound = ad.bindNativeAd(card.binder());
                if (bound instanceof AdBindingResult.Failure) {
                    slots.remove(key);
                    result.fail("bind:" + ((AdBindingResult.Failure) bound).getMissingAssetName());
                    return;
                }
                card.view.measure(View.MeasureSpec.makeMeasureSpec(slot.width, View.MeasureSpec.EXACTLY),
                    View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
                slot.height = card.view.getMeasuredHeight();
                attach(slot, card.view);
                result.ok((int) Math.ceil(slot.height / cssScale));
            }

            @Override public void onAdFailedToLoad(@NonNull AdRequestError e) {
                if (slots.get(key) == slot) slots.remove(key);
                result.fail(e.getDescription());
            }
        });
    }

    private void loadFeed(String key, Slot slot, String unit, Result result) {
        FeedAdAppearance look = new FeedAdAppearance.Builder(Math.round(slot.width / density)).setCardCornerRadius(14.0).build();
        FeedAd feed = new FeedAd.Builder(activity, new AdRequest.Builder(unit).build(), look).build();
        RecyclerView list = new RecyclerView(activity);
        list.setLayoutManager(new LinearLayoutManager(activity));
        slot.feed = list;
        final boolean[] answered = { false };
        feed.setLoadListener(new FeedAdLoadListener() {
            @Override public void onAdLoaded() {
                if (answered[0]) return;
                answered[0] = true;
                if (slots.get(key) != slot) { result.fail("gone"); return; }
                attach(slot, list);
                result.ok(Math.round(slot.height / cssScale));
            }

            @Override public void onAdFailedToLoad(@NonNull AdRequestError e) {
                if (answered[0]) return;
                answered[0] = true;
                if (slots.get(key) == slot) slots.remove(key);
                result.fail(e.getDescription());
            }
        });
        // Adapter ulanishi yuklashni o'zi boshlaydi, shuning uchun u tinglovchidan keyin turadi.
        // preloadAd() chaqirilmaydi: ikkinchi marta so'ralsa SDK onAdFailedToLoad qaytaradi va joy o'chib ketardi
        list.setAdapter(new FeedAdAdapter(feed));
    }

    private void attach(Slot slot, View ad) {
        slot.ad = ad;
        slot.host = new AdHost(activity, slot);
        slot.host.addView(ad, new FrameLayout.LayoutParams(slot.width, slot.height, Gravity.TOP | Gravity.START));
        parent().addView(slot.host, params(web.getWidth(), Math.max(1, web.getHeight()), Gravity.TOP | Gravity.START));
        if (bannerBox != null) bannerBox.bringToFront();
        position();
    }

    void move(String key, float x, float y, boolean visible) {
        Slot slot = slots.get(key);
        if (slot == null) return;
        slot.x = x;
        slot.docY = y;
        slot.visible = visible;
        position();
    }

    private void position() {
        for (Slot slot : slots.values()) {
            if (slot.host == null) continue;
            int height = Math.max(1, web.getHeight() - safeTop - safeBottom);
            ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) slot.host.getLayoutParams();
            int left = web.getLeft(), top = web.getTop() + safeTop;
            if (lp.leftMargin != left || lp.topMargin != top || lp.width != web.getWidth() || lp.height != height) {
                lp.leftMargin = left;
                lp.topMargin = top;
                lp.width = web.getWidth();
                lp.height = height;
                slot.host.setLayoutParams(lp);
            }
            float y = slot.docY * cssScale - web.getScrollY() - safeTop;
            slot.ad.setTranslationX(slot.x * cssScale);
            slot.ad.setTranslationY(y);
            boolean inView = y < height && y + slot.height > 0;
            slot.host.setVisibility(slot.visible && inView ? View.VISIBLE : View.INVISIBLE);
        }
    }

    void remove(String key) {
        Slot slot = slots.remove(key);
        if (slot != null && slot.host != null) parent().removeView(slot.host);
    }

    void clearInline() {
        Iterator<Slot> it = slots.values().iterator();
        while (it.hasNext()) {
            Slot slot = it.next();
            if (slot.host != null) parent().removeView(slot.host);
            it.remove();
        }
    }

    /* Reklama ustida boshlangan surish ham sahifani suradi; bosish esa reklamaga boradi */
    @SuppressLint("ViewConstructor")
    private class AdHost extends FrameLayout {
        private final Slot slot;
        private final int slop;
        private float startX, startY;
        private boolean forwarding;

        AdHost(Context context, Slot slot) {
            super(context);
            this.slot = slot;
            this.slop = ViewConfiguration.get(context).getScaledTouchSlop();
            setClipChildren(true);
            setClipToPadding(true);
        }

        @Override
        public boolean onInterceptTouchEvent(MotionEvent e) {
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
                startX = e.getX();
                startY = e.getY();
                forwarding = false;
                return false;
            }
            if (e.getActionMasked() == MotionEvent.ACTION_MOVE) {
                float dx = e.getX() - startX, dy = e.getY() - startY;
                if (Math.abs(dy) > slop && Math.abs(dy) > Math.abs(dx)) {
                    int dir = dy < 0 ? 1 : -1;
                    // lenta o'z ichida suriladi — faqat sahifa shu tomonga boshqa surilmaydigan bo'lsa
                    if (slot.feed != null && slot.feed.canScrollVertically(dir) && !web.canScrollVertically(dir)) return false;
                    forwarding = true;
                    MotionEvent down = MotionEvent.obtain(e);
                    down.setAction(MotionEvent.ACTION_DOWN);
                    down.setLocation(startX, startY + safeTop);
                    web.onTouchEvent(down);
                    down.recycle();
                    return true;
                }
            }
            return false;
        }

        @SuppressLint("ClickableViewAccessibility")
        @Override
        public boolean onTouchEvent(MotionEvent e) {
            if (!forwarding) return false;
            MotionEvent copy = MotionEvent.obtain(e);
            copy.setLocation(e.getX(), e.getY() + safeTop);
            web.onTouchEvent(copy);
            copy.recycle();
            return true;
        }
    }

    /* ---------- Nativ reklama kartasi ---------- */

    private static class RatingText extends TextView implements Rating {
        private float rating;

        RatingText(Context context) { super(context); }

        @Override public float getRating() { return rating; }

        @Override public void setRating(float value) {
            rating = value;
            setText("★ " + value);
        }
    }

    private class Card {
        final NativeAdView view;
        private final ImageView icon, favicon, feedback;
        private final TextView title, sponsored, age, body, warning, domain, price, reviews, action;
        private final RatingText rating;
        private final MediaView media;

        Card(Context c) {
            view = new NativeAdView(c);
            GradientDrawable bg = new GradientDrawable();
            bg.setColor(Color.parseColor("#151918"));
            bg.setCornerRadius(dp(14));
            LinearLayout column = new LinearLayout(c);
            column.setOrientation(LinearLayout.VERTICAL);
            column.setBackground(bg);
            column.setPadding(dp(12), dp(12), dp(12), dp(12));

            icon = new ImageView(c);
            favicon = new ImageView(c);
            feedback = new ImageView(c);
            title = text(c, 15, "#FFFFFF", true, 2);
            sponsored = text(c, 11, "#8C958F", false, 1);
            age = text(c, 11, "#8C958F", false, 1);
            body = text(c, 13, "#C9D0CB", false, 3);
            warning = text(c, 10, "#8C958F", false, 4);
            domain = text(c, 11, "#8C958F", false, 1);
            price = text(c, 12, "#FFFFFF", true, 1);
            reviews = text(c, 11, "#8C958F", false, 1);
            rating = new RatingText(c);
            rating.setTextColor(Color.parseColor("#FFC94A"));
            rating.setTextSize(11);

            LinearLayout head = row(c);
            head.addView(icon, new LinearLayout.LayoutParams(dp(40), dp(40)));
            LinearLayout names = new LinearLayout(c);
            names.setOrientation(LinearLayout.VERTICAL);
            names.setPadding(dp(10), 0, dp(8), 0);
            names.addView(title);
            LinearLayout meta = row(c);
            meta.addView(sponsored);
            meta.addView(age, gap());
            meta.addView(favicon, new LinearLayout.LayoutParams(dp(12), dp(12)));
            meta.addView(domain, gap());
            names.addView(meta);
            head.addView(names, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            head.addView(feedback, new LinearLayout.LayoutParams(dp(22), dp(22)));
            column.addView(head);
            column.addView(body, below(ViewGroup.LayoutParams.WRAP_CONTENT, 8));

            media = new MediaView(c);
            column.addView(media, below(dp(180), 10));

            LinearLayout info = row(c);
            info.addView(rating);
            info.addView(reviews, gap());
            info.addView(price, gap());
            column.addView(info, below(ViewGroup.LayoutParams.WRAP_CONTENT, 6));

            action = text(c, 14, "#0B0D0C", true, 1);
            action.setGravity(Gravity.CENTER);
            GradientDrawable lime = new GradientDrawable();
            lime.setColor(Color.parseColor("#B8EC4A"));
            lime.setCornerRadius(dp(10));
            action.setBackground(lime);
            action.setPadding(dp(12), dp(11), dp(12), dp(11));
            column.addView(action, below(ViewGroup.LayoutParams.WRAP_CONTENT, 10));
            column.addView(warning, below(ViewGroup.LayoutParams.WRAP_CONTENT, 6));

            view.addView(column, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        }

        NativeAdViewBinder binder() {
            return new NativeAdViewBinder.Builder(view)
                .setIconView(icon).setFaviconView(favicon).setFeedbackView(feedback)
                .setTitleView(title).setSponsoredView(sponsored).setAgeView(age)
                .setBodyView(body).setWarningView(warning).setDomainView(domain)
                .setPriceView(price).setReviewCountView(reviews).setRatingView(rating)
                .setCallToActionView(action).setMediaView(media)
                .build();
        }

        private TextView text(Context c, int sp, String color, boolean bold, int lines) {
            TextView t = new TextView(c);
            t.setTextSize(sp);
            t.setTextColor(Color.parseColor(color));
            if (bold) t.setTypeface(t.getTypeface(), android.graphics.Typeface.BOLD);
            t.setMaxLines(lines);
            t.setEllipsize(TextUtils.TruncateAt.END);
            return t;
        }

        private LinearLayout row(Context c) {
            LinearLayout r = new LinearLayout(c);
            r.setGravity(Gravity.CENTER_VERTICAL);
            return r;
        }

        private LinearLayout.LayoutParams gap() {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.leftMargin = dp(8);
            return lp;
        }

        private LinearLayout.LayoutParams below(int height, int top) {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, height);
            lp.topMargin = dp(top);
            return lp;
        }
    }
}
