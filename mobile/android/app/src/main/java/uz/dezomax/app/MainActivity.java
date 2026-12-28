package uz.dezomax.app;

import android.Manifest;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.ScriptHandler;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import com.getcapacitor.BridgeActivity;

import java.util.Collections;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    private int lastTopDp = -1, lastBotDp = -1;
    static volatile long introUntil = 0;   // intro tugaydigan vaqt (uptime) — ochilish reklamasi shuni kutadi (AdsPlugin)
    private ScriptHandler topInsetScript;

    /* ---- Xatolar jurnali: ilova yiqilsa yoki sahifa jarayoni o'chsa — sababi saqlanadi,
       keyingi ochilishda oynada ko'rsatiladi (foydalanuvchi skrinshot qilib yuboradi). ---- */
    private static long lastGoneAt = 0;
    private static int goneCount = 0;

    static void noteProblem(android.content.Context ctx, String what, Throwable e) {
        try {
            StringBuilder sb = new StringBuilder();
            sb.append(new java.text.SimpleDateFormat("dd.MM HH:mm:ss", Locale.US).format(new java.util.Date()))
              .append("  v").append(BuildConfig.VERSION_NAME).append(" · Android ").append(Build.VERSION.RELEASE)
              .append(" · ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append('\n').append(what);
            if (e != null) {
                java.io.StringWriter w = new java.io.StringWriter();
                e.printStackTrace(new java.io.PrintWriter(w));
                sb.append('\n').append(w);
            }
            String s = sb.length() > 3500 ? sb.substring(0, 3500) : sb.toString();
            ctx.getSharedPreferences("dezomax", MODE_PRIVATE).edit().putString("lastProblem", s).commit();
        } catch (Throwable ignored) {}
        if (what != null && what.startsWith("WebView")) {
            long now = System.currentTimeMillis();
            goneCount = now - lastGoneAt < 60000 ? goneCount + 1 : 1;
            lastGoneAt = now;
        }
    }

    /* Sahifa jarayoni qisqa vaqtda ketma-ket o'chsa — qayta yaratib aylanib qolmaymiz */
    static boolean tooManyGone() { return goneCount > 3; }

    private void showLastProblem(SharedPreferences prefs) {
        String p = prefs.getString("lastProblem", null);
        if (p == null) return;
        prefs.edit().remove("lastProblem").apply();
        new android.app.AlertDialog.Builder(this)
            .setTitle("Oldingi safar xatolik bo‘ldi")
            .setMessage("Iltimos, shu oynani skrinshot qilib yuboring — tuzatamiz.\n\n" + p)
            .setPositiveButton("Nusxalash", (d, w) -> {
                android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(android.content.ClipData.newPlainText("DezoMax xato", p));
            })
            .setNegativeButton("Yopish", null)
            .show();
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            noteProblem(getApplicationContext(), "Ilova xatosi (" + t.getName() + ")", e);
            if (prev != null) prev.uncaughtException(t, e);
        });
        registerPlugin(CastPlugin.class);
        registerPlugin(AdsPlugin.class);
        registerPlugin(BillingPlugin.class);
        registerPlugin(DownloadPlugin.class);
        registerPlugin(WidgetPlugin.class);
        registerPlugin(ScreenPlugin.class);
        registerPlugin(UpdatePlugin.class);
        super.onCreate(savedInstanceState);
        if (savedInstanceState == null && !getPackageName().endsWith(".admin")) showIntro();
        openFromWidget(getIntent(), 400);   // vidjet yoki bildirishnoma bosilgan bo'lsa — o'sha sahifa
        // offline sahifada «orqaga»: pleyerni yopadi, ro'yxatda ilovani yig'adi — keshdagi saytga o'tib ketmaydi
        getOnBackPressedDispatcher().addCallback(this, new androidx.activity.OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView w = getBridge() != null ? getBridge().getWebView() : null;
                if (w != null && w.getUrl() != null && w.getUrl().contains("offline.html")) {
                    w.evaluateJavascript("!!(window.dzxBack && window.dzxBack())", closed -> { if (!"true".equals(closed)) moveTaskToBack(true); });
                    return;
                }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
        // Firebase push: «dezomax» mavzusi (ilova yopiq bo'lsa ham bildirishnoma). Intro paytida asosiy oqimni band qilmaslik uchun keyinroq, fon oqimida
        final android.content.Context appCtx = getApplicationContext();
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> new Thread(() -> DezoPushService.subscribe(appCtx)).start(), 3000);

        WebView webView = getBridge() != null ? getBridge().getWebView() : null;


        // Saytdagi AdSense bannerlari ilova ichida ham to'g'ri hisoblansin (Google WebView API for Ads)
        if (webView != null) {
            try { com.google.android.gms.ads.MobileAds.registerWebView(webView); } catch (Exception ignored) {}
        }

        // Bosh sahifadagi treyler ovozini yoqqanda video to'xtab qolmasin:
        // WebView ovozli videoni ham to'g'ridan-to'g'ri o'ynata oladi
        if (webView != null) {
            webView.getSettings().setMediaPlaybackRequiresUserGesture(false);

            // YouTube telefon brauzeriga «mobil» pleyer beradi — u videoning o'rtasida pauza/play
            // belgisini ko'rsatadi (bosh sahifa karuselida ko'rinib qolardi). Kompyuter brauzeri deb
            // tanishtiramiz: YouTube belgilarsiz pleyer beradi. Sayt dizayni ekran eniga qaraydi, UA'ga emas.
            String ua = webView.getSettings().getUserAgentString();
            java.util.regex.Matcher chrome = java.util.regex.Pattern.compile("Chrome/([\\d.]+)").matcher(ua == null ? "" : ua);
            String ver = chrome.find() ? chrome.group(1) : "140.0.0.0";
            // oxirida telefon modeli — Akkaunt → Qurilmalar ro'yxatida ko'rinadi (masalan «Samsung SM-A515F»)
            String maker = Build.MANUFACTURER == null ? "" : Build.MANUFACTURER.trim();
            String model = Build.MODEL == null ? "" : Build.MODEL.trim();
            if (!maker.isEmpty() && !model.toLowerCase().startsWith(maker.toLowerCase()))
                model = Character.toUpperCase(maker.charAt(0)) + maker.substring(1) + " " + model;
            model = model.replaceAll("[^\\w .\\-]", "").trim();
            // Android TV (Artel, Shivaki, Xiaomi, pristavkalar) — sayt pult rejimiga o'tadi (js/common.js: DezoMaxTV)
            android.app.UiModeManager ui = (android.app.UiModeManager) getSystemService(UI_MODE_SERVICE);
            boolean tv = (ui != null && ui.getCurrentModeType() == android.content.res.Configuration.UI_MODE_TYPE_TELEVISION)
                || getPackageManager().hasSystemFeature("android.software.leanback");
            webView.getSettings().setUserAgentString(
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + ver + " Safari/537.36 DezoMaxApp"
                + (tv ? " DezoMaxTV" : "")
                + (model.isEmpty() ? "" : " (" + model + ")"));
        }

        // To'liq ekran — barcha telefonlarda (Android 15 dan eskilarida ham):
        // sahifa oyna chetigacha chiziladi, kamera qirqimi (notch) joyiga ham chiqadi,
        // soat/batareya qatori ko'rinib turadi, sahifa uning ORTIDAN boshlanadi (treyler eng tepagacha chiqadi).
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        // Pastda navbar tizim paneli ostida qolmasligi uchun joy qoldiriladi.
        // Tepadagi soat qatori (yoki kamera qirqimi) balandligi sahifaga --app-sat CSS o'zgaruvchisi bo'lib beriladi
        // (logo va profil tugmasi soat ostiga tushmaydi, video esa eng tepagacha chiqadi).
        View decor = getWindow().getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(decor, (v, insets) -> {
            int types = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();
            Insets bars = insets.getInsets(types);
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            boolean keyboard = insets.isVisible(WindowInsetsCompat.Type.ime());
            // Video katta ekranda (js/app-native.js soat qatorini yashiradi) — hech qanday chekinish yo'q,
            // video kamera qirqimi joyini ham to'ldiradi (avval gorizontal holatda kamera tomonida qora chiziq qolardi)
            boolean full = !insets.isVisible(WindowInsetsCompat.Type.statusBars()) && !keyboard;

            // Pastki tizim paneli (ishora chizig'i / tugmalar) ham sahifa ustida — pastda qora chiziq qolmaydi.
            // Uning balandligi sahifaga --app-sab bo'lib beriladi (pastki menyu va tugmalar uning ustida turadi).
            // Klaviatura ochiq bo'lsa — sahifa klaviatura ustida tugaydi (yozish maydoni yopilib qolmasin).
            if (full) v.setPadding(0, 0, 0, 0);
            else v.setPadding(bars.left, 0, bars.right, keyboard ? ime.bottom : 0);

            float density = getResources().getDisplayMetrics().density;
            applyTopInset(full ? 0 : Math.round(bars.top / density), full || keyboard ? 0 : Math.round(bars.bottom / density));

            // WebView o'zi yana chekinish qo'shmasin (sahifadagi env() qiymatlari 0 bo'ladi)
            return new WindowInsetsCompat.Builder(insets).setInsets(types, Insets.NONE).build();
        });
        ViewCompat.requestApplyInsets(decor);

        // 5.5 gacha bildirishnomalar o'rtacha muhimlikdagi «Default» kanalida edi (tepadan tushmasdi).
        // Endi «dezomax_news» (yuqori muhimlik) ishlatiladi — eskisini sozlamalardan olib tashlaymiz.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            android.app.NotificationManager nm = getSystemService(android.app.NotificationManager.class);
            if (nm != null && nm.getNotificationChannel("default") != null) nm.deleteNotificationChannel("default");
        }

        // Ilova yangilanganda WebView keshini tozalaymiz — aks holda yangi APK
        // o'rnatilgandan keyin ham eski sahifalar ko'rinib qolishi mumkin.
        // Sevimlilar, akkaunt va boshqa localStorage ma'lumotlari saqlanib qoladi.
        SharedPreferences prefs = getSharedPreferences("dezomax", MODE_PRIVATE);
        showLastProblem(prefs);
        int current = BuildConfig.VERSION_CODE;
        if (prefs.getInt("webCacheVersion", 0) != current) {
            if (webView != null) {
                webView.clearCache(true);
                webView.reload();
            }
            prefs.edit().putInt("webCacheVersion", current).apply();
        }

        // Android 13 va yangisida bildirishnomalarga ruxsat kod bilan so'raladi (aks holda xabarlar chiqmaydi).
        // Rad etilsa ham har safar bezovta qilmaymiz — eng ko'pi bilan 3 marta so'raymiz.
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
            int asked = prefs.getInt("notifAsked", 0);
            if (asked < 3) {
                prefs.edit().putInt("notifAsked", asked + 1).apply();
                ActivityCompat.requestPermissions(this,
                    new String[]{ Manifest.permission.POST_NOTIFICATIONS }, 7001);
            }
        }

        // QR kod skanerlash (Televizorda ko'ring banneri) uchun kamera ruxsati.
        // Rad etilsa ham har safar bezovta qilmaymiz — eng ko'pi bilan 3 marta so'raymiz.
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
            int askedCam = prefs.getInt("cameraAsked", 0);
            if (askedCam < 3) {
                prefs.edit().putInt("cameraAsked", askedCam + 1).apply();
                ActivityCompat.requestPermissions(this,
                    new String[]{ Manifest.permission.CAMERA }, 7002);
            }
        }
    }

    /* Kirishdagi 5 soniyalik intro: APK ichidagi sahifa (assets/intro), internet kerak emas. Ostida sayt yuklanib turadi */
    private void showIntro() {
        try {
            introUntil = android.os.SystemClock.uptimeMillis() + 5000;
            final WebView intro = new WebView(this);
            intro.setBackgroundColor(android.graphics.Color.BLACK);
            intro.getSettings().setJavaScriptEnabled(true);
            intro.getSettings().setAllowFileAccess(true);
            intro.setClickable(true);
            addContentView(intro, new android.view.ViewGroup.LayoutParams(android.view.ViewGroup.LayoutParams.MATCH_PARENT, android.view.ViewGroup.LayoutParams.MATCH_PARENT));
            intro.setElevation(10000f);
            intro.loadUrl("file:///android_asset/intro/index.html");
            // Intro ostida sayt GPU'da birinchi kadrlarini chizsa (Vulkan, 130–450 ms) intro qotadi — sayt yuklanadi, lekin chizilishi intro oxirigacha kutadi
            final WebView site = getBridge() != null ? getBridge().getWebView() : null;
            if (site != null) {
                site.setVisibility(android.view.View.INVISIBLE);
                site.postDelayed(() -> site.setVisibility(android.view.View.VISIBLE), 4200);
            }
            // O harfi ichiga kirishdan oldin fon shaffof bo'ladi — teshik ortidan sayt ko'rinadi
            intro.postDelayed(() -> intro.setBackgroundColor(android.graphics.Color.TRANSPARENT), 3000);
            intro.postDelayed(() -> {
                android.view.ViewGroup parent = (android.view.ViewGroup) intro.getParent();
                if (parent != null) parent.removeView(intro);
                intro.destroy();
            }, 5100);
        } catch (Exception e) { introUntil = 0; }   // WebView ochilmasa — introsiz davom etadi
    }

    /* Bosh ekran vidjeti bosilganda — o'sha sahifa (kino, qidiruv, yuklanganlar...). DzxWidgets.open */
    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        openFromWidget(intent, 0);
    }

    private void openFromWidget(android.content.Intent intent, long delay) {
        if (intent == null) return;
        String path = intent.getStringExtra(DzxWidgets.EXTRA_PATH);
        // QR kirish havolasi: dezomax://tv?code=XXXXXXXX — hisob sahifasi tasdiqlashni so'raydi (o'zi ruxsat bermaydi)
        android.net.Uri link = intent.getData();
        if (link != null && "dezomax".equals(link.getScheme()) && "tv".equals(link.getHost())) {
            String code = link.getQueryParameter("code");
            if (code != null && code.matches("[A-Z0-9]{8}")) path = "account.html?tvcode=" + code;
            intent.setData(null);
        }
        if (path == null || path.isEmpty() || !path.matches("[\\w./?=&%-]+")) return;
        intent.removeExtra(DzxWidgets.EXTRA_PATH);       // ekran burilganda qayta ochilmasin
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) return;
        // birinchi ochilishda — ilova o'z bosh sahifasini yuklashni boshlagandan keyin
        webView.postDelayed(() -> webView.loadUrl(DzxWidgets.BASE + path), delay);
    }

    /* Tepadagi chekinish (soat qatori / kamera qirqimi) balandligini sahifaga beramiz:
       - hozir ochiq sahifaga darhol;
       - keyingi har bir sahifaga — u chizilishidan oldin (document start skripti), header sakramasin. */
    private void applyTopInset(int topDp, int botDp) {
        if ((topDp == lastTopDp && botDp == lastBotDp) || getBridge() == null) return;
        lastTopDp = topDp; lastBotDp = botDp;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        String script = String.format(Locale.US,
            "(function(){var v='%dpx',b='%dpx';function s(){var d=document.documentElement;if(d){d.style.setProperty('--app-sat',v);d.style.setProperty('--app-sab',b);" +
            // menyu soat qatori ostiga kirib ketmasin — sayt CSS'i nima desa ham ilovaning qoidasi ustun (:not(#_))
            "if(!document.getElementById('dzx-inset')){var c=document.createElement('style');c.id='dzx-inset';" +
            "c.textContent='html body header.h5.h5-nav:not(#_){padding-top:max(var(--app-sat,0px),30px)!important}.pack-toast{display:none!important}';d.appendChild(c)}" +
            "return true}return false}" +
            "if(!s()){new MutationObserver(function(m,o){if(s())o.disconnect()}).observe(document,{childList:true})}})();",
            topDp, botDp);

        webView.post(() -> {
            webView.evaluateJavascript(script, null);
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                if (topInsetScript != null) topInsetScript.remove();
                topInsetScript = WebViewCompat.addDocumentStartJavaScript(webView, script, Collections.singleton("*"));
            }
        });
    }
}
