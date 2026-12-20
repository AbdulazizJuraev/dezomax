package uz.dezomax.app;

import android.content.Context;
import android.media.AudioManager;
import android.provider.Settings;
import android.view.WindowManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* Pleyerda barmoq bilan surish: telefonning o'z ovozi va ekran yorug'ligi.
   Yorug'lik faqat DezoMax oynasiga qo'llanadi (ruxsat so'ralmaydi), -1 — telefon sozlamasiga qaytish. */
@CapacitorPlugin(name = "DezoScreen")
public class ScreenPlugin extends Plugin {

    private AudioManager audio() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    @PluginMethod
    public void get(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            AudioManager am = audio();
            int max = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
            float light = getActivity().getWindow().getAttributes().screenBrightness;
            if (light < 0) {
                try {
                    light = Settings.System.getInt(getContext().getContentResolver(), Settings.System.SCREEN_BRIGHTNESS) / 255f;
                } catch (Settings.SettingNotFoundException e) {
                    light = 0.5f;
                }
            }
            JSObject res = new JSObject();
            res.put("volume", (double) am.getStreamVolume(AudioManager.STREAM_MUSIC) / max);
            res.put("brightness", (double) Math.max(0f, Math.min(1f, light)));
            call.resolve(res);
        });
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        double value = call.getData().optDouble("value", -1);
        if (value < 0) { call.reject("value"); return; }
        AudioManager am = audio();
        int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        try {
            am.setStreamVolume(AudioManager.STREAM_MUSIC, (int) Math.round(Math.min(1, value) * max), 0);
            call.resolve();
        } catch (SecurityException e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void setBrightness(PluginCall call) {
        double value = call.getData().optDouble("value", -1);
        getActivity().runOnUiThread(() -> {
            WindowManager.LayoutParams lp = getActivity().getWindow().getAttributes();
            lp.screenBrightness = value < 0 ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
                    : (float) Math.max(0.01, Math.min(1, value));
            getActivity().getWindow().setAttributes(lp);
            call.resolve();
        });
    }
}
