package uz.dezomax.app;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import android.webkit.WebView;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.WebViewListener;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.yandex.mobile.ads.appopenad.AppOpenAd;
import com.yandex.mobile.ads.appopenad.AppOpenAdEventListener;
import com.yandex.mobile.ads.appopenad.AppOpenAdLoadListener;
import com.yandex.mobile.ads.appopenad.AppOpenAdLoader;
import com.yandex.mobile.ads.common.AdRequestError;
import com.yandex.mobile.ads.common.ImpressionData;
import com.yandex.mobile.ads.interstitial.InterstitialAdEventListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoadListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoader;

/* Reklama: kino oldidan to'liq ekranli (js/ads.js → Ads.preroll), ilova ochilganda (Ads.appOpen),
   pastki banner, sahifa ichidagi nativ va lenta (AdViews.java — 1.12.0 dan).
   Yandex (blok ID 'R-M-…', yandexUnitId) birinchi; berilmasa — AdMob (adUnitId, 'ca-app-pub-…').
   Blok ID'lar sayt tomonidan beriladi (ADS_CONFIG), shuning uchun ularni o'zgartirish uchun ilovani yangilash shart emas.
   Yandex SDK o'zi ishga tushadi (manifest provider), AdMob — load() da. */
@CapacitorPlugin(name = "DezoAds")
public class AdsPlugin extends Plugin {
    private boolean busy;
    private AdViews views;

    @Override
    public void load() {
        // yangi sahifa ochilganda eski sahifadagi nativ/lenta reklamalar olib tashlanadi
        // Keyinroq (post) ulanadi: Bridge.Builder plaginlar yuklangach listenerlar ro'yxatini almashtiradi
        new android.os.Handler(android.os.Looper.getMainLooper()).post(() ->
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageStarted(WebView webView) { if (views != null) views.clearInline(); }
            }));
        new Thread(() -> {
            try { MobileAds.initialize(getContext(), status -> {}); } catch (Exception ignored) {}
        }).start();
    }

    private void done(PluginCall call, String err) {
        busy = false;
        if (err == null) call.resolve(); else call.reject(err);
    }

    private boolean noActivity() { return getActivity() == null || getActivity().isFinishing(); }

    @PluginMethod
    public void interstitial(PluginCall call) {
        String ya = call.getString("yandexUnitId");
        String unit = call.getString("adUnitId");
        boolean useYa = ya != null && !ya.isEmpty();
        if (!useYa && (unit == null || unit.isEmpty())) { call.reject("no_unit"); return; }
        if (busy) { call.reject("busy"); return; }
        busy = true;
        if (useYa) { yandexInterstitial(call, ya); return; }

        getActivity().runOnUiThread(() -> InterstitialAd.load(getContext(), unit, new AdRequest.Builder().build(),
            new InterstitialAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull InterstitialAd ad) {
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() { done(call, null); }

                        @Override
                        public void onAdFailedToShowFullScreenContent(@NonNull AdError e) { done(call, e.getMessage()); }
                    });
                    if (noActivity()) { done(call, "no_activity"); return; }
                    ad.show(getActivity());
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError e) { done(call, e.getMessage()); }
            }));
    }

    /* Yandex interstitial — yuklanadi va darhol ko'rsatiladi; yopilganda call.resolve() (kino shundan keyin boshlanadi) */
    private void yandexInterstitial(PluginCall call, String unit) {
        getActivity().runOnUiThread(() -> {
            InterstitialAdLoader loader = new InterstitialAdLoader(getContext());
            loader.loadAd(new com.yandex.mobile.ads.common.AdRequest.Builder(unit).build(), new InterstitialAdLoadListener() {
                @Override
                public void onAdLoaded(@NonNull com.yandex.mobile.ads.interstitial.InterstitialAd ad) {
                    ad.setAdEventListener(new InterstitialAdEventListener() {
                        @Override public void onAdShown() {}
                        @Override public void onAdFailedToShow(@NonNull com.yandex.mobile.ads.common.AdError e) { done(call, e.getDescription()); }
                        @Override public void onAdDismissed() { done(call, null); }
                        @Override public void onAdClicked() {}
                        @Override public void onAdImpression(@Nullable ImpressionData d) {}
                    });
                    if (noActivity()) { done(call, "no_activity"); return; }
                    ad.show(getActivity());
                }

                @Override
                public void onAdFailedToLoad(@NonNull AdRequestError e) { done(call, e.getDescription()); }
            });
        });
    }

    /* ---------- Banner, nativ, lenta ---------- */

    @PluginMethod
    public void caps(PluginCall call) {
        JSObject out = new JSObject();
        out.put("inline", true);
        out.put("float", true);   // banner pastki menyu tepasida tura oladi (1.13.0)
        call.resolve(out);
    }

    private interface Job { void run(AdViews v); }

    private void ui(PluginCall call, Job job) {
        if (noActivity()) { call.reject("no_activity"); return; }
        getActivity().runOnUiThread(() -> {
            try {
                if (views == null) views = new AdViews(getActivity(), getBridge().getWebView());
                job.run(views);
            } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        });
    }

    private AdViews.Result answer(PluginCall call) {
        return new AdViews.Result() {
            @Override public void ok(int cssHeight) {
                JSObject out = new JSObject();
                out.put("height", cssHeight);
                call.resolve(out);
            }
            @Override public void fail(String why) { call.reject(why == null ? "no_fill" : why); }
        };
    }

    private float num(PluginCall call, String name) {
        Double v = call.getDouble(name);
        return v == null ? 0f : v.floatValue();
    }

    @PluginMethod
    public void banner(PluginCall call) {
        ui(call, v -> v.banner(call.getString("unit", ""), num(call, "above"), num(call, "vw"), answer(call)));
    }

    @PluginMethod
    public void bannerVisible(PluginCall call) {
        ui(call, v -> { v.bannerVisible(Boolean.TRUE.equals(call.getBoolean("on", true)), num(call, "above"), num(call, "vw")); call.resolve(); });
    }

    @PluginMethod
    public void inline(PluginCall call) {
        ui(call, v -> {
            v.insets(num(call, "top"), num(call, "bottom"));
            v.inline(call.getString("key", ""), call.getString("type", "native"), call.getString("unit", ""),
                num(call, "x"), num(call, "y"), num(call, "w"), num(call, "h"), num(call, "vw"), answer(call));
        });
    }

    @PluginMethod
    public void move(PluginCall call) {
        ui(call, v -> {
            v.insets(num(call, "top"), num(call, "bottom"));
            v.move(call.getString("key", ""), num(call, "x"), num(call, "y"), Boolean.TRUE.equals(call.getBoolean("visible", true)));
            call.resolve();
        });
    }

    @PluginMethod
    public void remove(PluginCall call) {
        ui(call, v -> { v.remove(call.getString("key", "")); call.resolve(); });
    }

    /* Ilova ochilganda reklama (Yandex App Open) */
    @PluginMethod
    public void appOpen(PluginCall call) {
        // kirish introsi tugamaguncha ochilish reklamasi chiqmaydi
        long wait = MainActivity.introUntil - android.os.SystemClock.uptimeMillis();
        if (wait > 0) { new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> appOpen(call), wait); return; }
        String unit = call.getString("yandexUnitId");
        if (unit == null || unit.isEmpty()) { call.reject("no_unit"); return; }
        if (busy) { call.reject("busy"); return; }
        busy = true;
        getActivity().runOnUiThread(() -> {
            AppOpenAdLoader loader = new AppOpenAdLoader(getContext());
            loader.loadAd(new com.yandex.mobile.ads.common.AdRequest.Builder(unit).build(), new AppOpenAdLoadListener() {
                @Override
                public void onAdLoaded(@NonNull AppOpenAd ad) {
                    ad.setAdEventListener(new AppOpenAdEventListener() {
                        @Override public void onAdShown() {}
                        @Override public void onAdFailedToShow(@NonNull com.yandex.mobile.ads.common.AdError e) { done(call, e.getDescription()); }
                        @Override public void onAdDismissed() { done(call, null); }
                        @Override public void onAdClicked() {}
                        @Override public void onAdImpression(@Nullable ImpressionData d) {}
                    });
                    if (noActivity()) { done(call, "no_activity"); return; }
                    ad.show(getActivity());
                }

                @Override
                public void onAdFailedToLoad(@NonNull AdRequestError e) { done(call, e.getDescription()); }
            });
        });
    }
}
