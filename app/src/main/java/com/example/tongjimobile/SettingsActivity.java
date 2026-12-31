package com.example.tongjimobile;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.TextUtils;
import android.webkit.CookieManager;
import android.view.View;
import android.widget.Button;
import android.widget.RadioGroup;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class SettingsActivity extends AppCompatActivity {

    private static final String LATEST_RELEASE_API =
            "https://api.github.com/repos/Entiesci/MyTongjiU/releases/latest";
    private static final String USER_INFO_URL =
            "https://all4u.tongji.edu.cn/tj-portal/site/user_info";
    private static final String PORTAL_MY_URL =
            "https://all4u.tongji.edu.cn/tj-portal/page/mobile/my";

    private Button checkUpdateButton;
    private TextView updateStatus;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        setContentView(R.layout.activity_settings);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.settingsRoot), (view, insets) -> {
            Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime()
            );
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        boolean dark = isDarkMode();
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setAppearanceLightStatusBars(!dark);
        controller.setAppearanceLightNavigationBars(!dark);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);

        findViewById(R.id.backButton).setOnClickListener(v -> finish());

        ((TextView) findViewById(R.id.appVersionValue)).setText(getAppVersion());
        ((TextView) findViewById(R.id.mobileScriptVersionValue))
                .setText(readScriptVersion("tongji-mobile.user.js"));
        ((TextView) findViewById(R.id.tabbarScriptVersionValue))
                .setText(readScriptVersion("tongji-tabbar.user.js"));
        ((TextView) findViewById(R.id.portalScriptVersionValue))
                .setText(readScriptVersion("all4u-func-menu.user.js"));

        setupThemeSelector();
        loadProfile();

        findViewById(R.id.openCenter).setOnClickListener(v -> {
            Intent intent = new Intent(SettingsActivity.this, MainActivity.class);
            intent.putExtra("open_url", PORTAL_MY_URL);
            intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(intent);
            finish();
        });

        findViewById(R.id.addWidgetButton).setOnClickListener(v -> requestPinWidget(TodayWidgetProvider.class));
        View addQuick = findViewById(R.id.addQuickWidgetButton);
        if (addQuick != null) addQuick.setOnClickListener(v -> requestPinWidget(QuickWidgetProvider.class));
        checkUpdateButton = findViewById(R.id.checkUpdateButton);
        updateStatus = findViewById(R.id.updateStatus);
        checkUpdateButton.setOnClickListener(v -> checkForUpdates());
    }

    private void loadProfile() {
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                URL url = new URL(USER_INFO_URL);
                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(8000);
                connection.setRequestProperty("Accept", "application/json");
                connection.setRequestProperty("User-Agent", "MyTongjiU-Android");
                String cookie = CookieManager.getInstance()
                        .getCookie("https://all4u.tongji.edu.cn");
                if (!TextUtils.isEmpty(cookie)) {
                    connection.setRequestProperty("Cookie", cookie);
                }
                if (connection.getResponseCode() != 200) return;

                String body = readStream(connection.getInputStream());
                JSONObject root = new JSONObject(body);
                JSONObject d = root.optJSONObject("d");
                if (d == null) return;

                String name = d.optString("user_name", "").trim();
                String number = d.optString("user_number", "").trim();
                String dept = d.optString("dept_name", "").trim();
                String identity = d.optString("identity_name", "").trim();
                if (name.isEmpty() && number.isEmpty()) return;

                runOnUiThread(() -> {
                    if (isFinishing()) return;
                    ((TextView) findViewById(R.id.profileAvatar))
                            .setText(name.isEmpty() ? "我" : name.substring(0, 1));
                    ((TextView) findViewById(R.id.profileName))
                            .setText(name.isEmpty() ? getString(R.string.profile_not_logged_in) : name);

                    StringBuilder meta = new StringBuilder();
                    if (!number.isEmpty()) meta.append("学号 ").append(number);
                    if (!identity.isEmpty()) {
                        if (meta.length() > 0) meta.append(" · ");
                        meta.append(identity);
                    }
                    if (meta.length() > 0) {
                        ((TextView) findViewById(R.id.profileMeta)).setText(meta.toString());
                    }
                    if (!dept.isEmpty()) {
                        TextView deptView = findViewById(R.id.profileDept);
                        deptView.setText(dept);
                        deptView.setVisibility(android.view.View.VISIBLE);
                    }
                });
            } catch (Exception ignored) {
            } finally {
                if (connection != null) connection.disconnect();
            }
        }).start();
    }

    private void setupThemeSelector() {
        RadioGroup group = findViewById(R.id.themeGroup);
        int mode = ThemePrefs.getNightMode(this);

        if (mode == AppCompatDelegate.MODE_NIGHT_NO) {
            group.check(R.id.themeLight);
        } else if (mode == AppCompatDelegate.MODE_NIGHT_YES) {
            group.check(R.id.themeDark);
        } else {
            group.check(R.id.themeSystem);
        }

        group.setOnCheckedChangeListener((radioGroup, checkedId) -> {
            int newMode;
            if (checkedId == R.id.themeDark) {
                newMode = AppCompatDelegate.MODE_NIGHT_YES;
            } else if (checkedId == R.id.themeLight) {
                newMode = AppCompatDelegate.MODE_NIGHT_NO;
            } else {
                newMode = AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM;
            }

            if (newMode != ThemePrefs.getNightMode(this)) {
                ThemePrefs.setNightMode(this, newMode);
            }
        });
    }

    private boolean isDarkMode() {
        int mask = getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK;
        return mask == Configuration.UI_MODE_NIGHT_YES;
    }

    private String getAppVersion() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return getString(R.string.unknown);
        }
    }

    private String readScriptVersion(String assetName) {
        Pattern pattern = Pattern.compile("@version\\s+([0-9.]+)");
        try (InputStream input = getAssets().open(assetName);
             BufferedReader reader = new BufferedReader(
                     new InputStreamReader(input, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                Matcher matcher = pattern.matcher(line);
                if (matcher.find()) {
                    return matcher.group(1);
                }
            }
        } catch (Exception ignored) {
        }
        return getString(R.string.unknown);
    }

    private void requestPinWidget(Class<?> providerClass) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                showWidgetUnsupported();
                return;
            }
            AppWidgetManager manager = AppWidgetManager.getInstance(this);
            if (!manager.isRequestPinAppWidgetSupported()) {
                showWidgetUnsupported();
                return;
            }
            ComponentName provider = new ComponentName(this, providerClass);
            boolean requested = manager.requestPinAppWidget(provider, null, null);
            if (requested) {
                Toast.makeText(this, R.string.add_widget_requested, Toast.LENGTH_SHORT).show();
            } else {
                showWidgetUnsupported();
            }
        } catch (Throwable t) {
            showWidgetUnsupported();
        }
    }

    private void showWidgetUnsupported() {
        new AlertDialog.Builder(this)
                .setTitle(R.string.widget_section)
                .setMessage(R.string.add_widget_unsupported)
                .setPositiveButton(android.R.string.ok, null)
                .show();
    }

    private void checkForUpdates() {
        checkUpdateButton.setEnabled(false);
        updateStatus.setText(R.string.checking_update);

        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                URL url = new URL(LATEST_RELEASE_API);
                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(10000);
                connection.setRequestProperty("Accept", "application/vnd.github+json");
                connection.setRequestProperty("User-Agent", "MyTongjiU-Android");

                int code = connection.getResponseCode();
                if (code == 404) {
                    runOnUiThread(() -> {
                        checkUpdateButton.setEnabled(true);
                        updateStatus.setText(R.string.update_none);
                    });
                    return;
                }

                if (code != 200) {
                    runOnUiThread(() -> {
                        checkUpdateButton.setEnabled(true);
                        updateStatus.setText(getString(R.string.update_failed) + "（HTTP " + code + "）");
                    });
                    return;
                }

                String body = readStream(connection.getInputStream());
                JSONObject release = new JSONObject(body);
                String tag = release.optString("tag_name", "").trim();
                String htmlUrl = "https://entiesci.github.io/MyTongjiU/";
                String releaseBody = release.optString("body", "").trim();
                String latestVersion = tag.replaceFirst("^[vV]", "");
                String currentVersion = getAppVersion();

                int compare = compareVersions(latestVersion, currentVersion);

                runOnUiThread(() -> {
                    checkUpdateButton.setEnabled(true);
                    if (compare > 0) {
                        updateStatus.setText(getString(R.string.update_found_title, latestVersion));
                        String message = releaseBody.isEmpty()
                                ? getString(R.string.update_found_message)
                                : releaseBody + "\n\n" + getString(R.string.update_found_message);
                        new AlertDialog.Builder(SettingsActivity.this)
                                .setTitle(getString(R.string.update_found_title, latestVersion))
                                .setMessage(message)
                                .setPositiveButton(R.string.go_download, (dialog, which) -> {
                                    if (!htmlUrl.isEmpty()) openUrl(htmlUrl);
                                })
                                .setNegativeButton(R.string.cancel, null)
                                .show();
                    } else {
                        updateStatus.setText(R.string.update_latest);
                    }
                });
            } catch (Exception e) {
                runOnUiThread(() -> {
                    checkUpdateButton.setEnabled(true);
                    updateStatus.setText(R.string.update_failed);
                });
            } finally {
                if (connection != null) connection.disconnect();
            }
        }).start();
    }

    private String readStream(InputStream input) throws Exception {
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(input, StandardCharsets.UTF_8))) {
            StringBuilder builder = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                builder.append(line).append('\n');
            }
            return builder.toString();
        }
    }

    private int compareVersions(String left, String right) {
        int[] a = parseVersion(left);
        int[] b = parseVersion(right);
        int length = Math.max(a.length, b.length);
        for (int i = 0; i < length; i++) {
            int va = i < a.length ? a[i] : 0;
            int vb = i < b.length ? b[i] : 0;
            if (va != vb) return Integer.compare(va, vb);
        }
        return 0;
    }

    private int[] parseVersion(String value) {
        String cleaned = value == null ? "" : value.replaceAll("[^0-9.]", "");
        if (cleaned.isEmpty()) return new int[]{0};
        String[] parts = cleaned.split("\\.");
        int[] result = new int[parts.length];
        for (int i = 0; i < parts.length; i++) {
            try {
                result[i] = Integer.parseInt(parts[i]);
            } catch (NumberFormatException e) {
                result[i] = 0;
            }
        }
        return result;
    }

    private void openUrl(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception e) {
            Toast.makeText(this, "无法打开链接", Toast.LENGTH_SHORT).show();
        }
    }
}
