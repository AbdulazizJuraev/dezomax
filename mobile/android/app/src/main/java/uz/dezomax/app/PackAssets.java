package uz.dezomax.app;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import org.json.JSONArray;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/* ============================================================
   APK ichidagi internetsiz to'plam (assets/pack/ — mobile/scripts/pack-assets.js).
   - Kod (aynan shu ?v= bilan) va doimiy rasmlar (sport, TV, Marvel) — har doim ilova ichidan.
   - Sahifalar, kinolar bazasi va qolgani — faqat internet yo'q bo'lsa (internet bor bo'lsa saytdagi yangisi).
   - Service worker so'rovlariga sahifa/baza berilmaydi: uning keshidagi yangiroq nusxa eskisi bilan almashib qolmasin.
   ============================================================ */
final class PackAssets {
    private static final String BASE = "/dezomax/";
    private static Set<String> shell;

    private static synchronized Set<String> shell(Context ctx) {
        if (shell != null) return shell;
        shell = new HashSet<>();
        try (InputStream in = ctx.getAssets().open("pack/shell.json")) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            JSONArray a = new JSONArray(out.toString("UTF-8"));
            for (int i = 0; i < a.length(); i++) shell.add(a.getString(i));
        } catch (Exception ignored) {}   // admin ilovasida to'plam yo'q
        return shell;
    }

    static boolean offline(Context ctx) {
        ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return false;
        NetworkCapabilities c = cm.getNetworkCapabilities(cm.getActiveNetwork());
        return c == null || !c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }

    static WebResourceResponse serve(Context ctx, WebResourceRequest request, boolean fromWorker) {
        Uri u = request.getUrl();
        String path = u.getPath();
        if (!"GET".equals(request.getMethod()) || !"abdulazizjuraev.github.io".equals(u.getHost())
            || path == null || !path.startsWith(BASE) || path.contains("..")) return null;
        String rel = path.substring(BASE.length());
        if (rel.isEmpty() || rel.endsWith("/")) rel += "index.html";
        String q = u.getEncodedQuery();
        boolean fixed = shell(ctx).contains(q == null ? rel : rel + "?" + q)
            || rel.startsWith("images/sport/") || rel.startsWith("images/tv/") || rel.startsWith("images/marvel/");
        if (!fixed) {
            if (!offline(ctx)) return null;
            if (fromWorker && !rel.startsWith("images/")) return null;
        }
        try {
            InputStream in = ctx.getAssets().open("pack/" + rel);
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            headers.put("Cache-Control", "no-cache");
            String ext = rel.substring(rel.lastIndexOf('.') + 1).toLowerCase(java.util.Locale.ROOT);
            String mime = ext.equals("html") ? "text/html" : ext.equals("js") ? "application/javascript"
                : ext.equals("css") ? "text/css" : ext.equals("json") ? "application/json"
                : ext.equals("svg") ? "image/svg+xml" : ext.equals("jpg") || ext.equals("jpeg") ? "image/jpeg"
                : "image/" + ext;
            return new WebResourceResponse(mime, mime.startsWith("image/") && !ext.equals("svg") ? null : "utf-8", 200, "OK", headers, in);
        } catch (Exception e) {
            return null;   // to'plamda yo'q — odatdagi yo'l
        }
    }
}
