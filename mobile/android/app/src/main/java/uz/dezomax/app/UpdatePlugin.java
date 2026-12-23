package uz.dezomax.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.InstallStatus;
import com.google.android.play.core.install.model.UpdateAvailability;

/* Ilova ichida yangilash (Google Play In-App Updates, «flexible»): yangi versiya orqa fonda yuklanadi,
   tayyor bo'lgach JS'ga «downloaded» hodisasi keladi va foydalanuvchi «Qayta ishga tushirish»ni bosadi.
   Faqat Play Market orqali o'rnatilgan ilovada ishlaydi; boshqa holda check() available:false qaytaradi. */
@CapacitorPlugin(name = "DezoUpdate")
public class UpdatePlugin extends Plugin {
    private static final int REQ = 7401;
    private AppUpdateManager mgr;
    private InstallStateUpdatedListener listener;

    private AppUpdateManager mgr() {
        if (mgr == null) mgr = AppUpdateManagerFactory.create(getContext());
        return mgr;
    }

    /* → { available, downloaded, versionCode } */
    @PluginMethod
    public void check(PluginCall call) {
        try {
            mgr().getAppUpdateInfo().addOnSuccessListener(info -> {
                JSObject r = new JSObject();
                boolean avail = info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                        && info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE);
                r.put("available", avail);
                r.put("downloaded", info.installStatus() == InstallStatus.DOWNLOADED);
                r.put("versionCode", info.availableVersionCode());
                call.resolve(r);
            }).addOnFailureListener(e -> {
                JSObject r = new JSObject();
                r.put("available", false);
                r.put("downloaded", false);
                call.resolve(r);
            });
        } catch (Throwable t) {
            JSObject r = new JSObject();
            r.put("available", false);
            r.put("downloaded", false);
            call.resolve(r);
        }
    }

    /* Yuklashni boshlaydi (Play o'zi kichik oyna ko'rsatadi) */
    @PluginMethod
    public void start(PluginCall call) {
        try {
            if (listener == null) {
                listener = state -> {
                    if (state.installStatus() == InstallStatus.DOWNLOADED) notifyListeners("downloaded", new JSObject());
                };
                mgr().registerListener(listener);
            }
            mgr().getAppUpdateInfo().addOnSuccessListener(info -> {
                try {
                    if (info.installStatus() == InstallStatus.DOWNLOADED) { notifyListeners("downloaded", new JSObject()); call.resolve(); return; }
                    if (info.updateAvailability() != UpdateAvailability.UPDATE_AVAILABLE || !info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)) { call.resolve(); return; }
                    mgr().startUpdateFlowForResult(info, getActivity(), AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build(), REQ);
                    call.resolve();
                } catch (Throwable t) { call.reject(String.valueOf(t.getMessage())); }
            }).addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage())));
        } catch (Throwable t) {
            call.reject(String.valueOf(t.getMessage()));
        }
    }

    /* Yuklab bo'lingan yangilanishni o'rnatadi va ilovani qayta ishga tushiradi */
    @PluginMethod
    public void complete(PluginCall call) {
        try { mgr().completeUpdate(); call.resolve(); } catch (Throwable t) { call.reject(String.valueOf(t.getMessage())); }
    }
}
