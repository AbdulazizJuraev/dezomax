package uz.dezomax.app;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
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

/* Reklama: kino oldidan to'liq ekranli (js/ads.js → Ads.preroll) va ilova ochilganda (Ads.appOpen).
   Yandex (blok ID 'R-M-…', yandexUnitId) birinchi; berilmasa — AdMob (adUnitId, 'ca-app-pub-…').
   Blok ID'lar sayt tomonidan beriladi (ADS_CONFIG), shuning uchun ularni o'zgartirish uchun ilovani yangilash shart emas.
   Yandex SDK o'zi ishga tushadi (manifest provider), AdMob — load() da. */
@CapacitorPlugin(name = "DezoAds")
public class AdsPlugin extends Plugin {
    private boolean busy;

    @Override
    public void load() {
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

    /* Ilova ochilganda reklama (Yandex App Open) */
    @PluginMethod
    public void appOpen(PluginCall call) {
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
