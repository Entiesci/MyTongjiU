package com.example.tongjimobile;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.text.TextUtils;
import android.view.PixelCopy;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.json.JSONObject;

public class MainActivity extends AppCompatActivity {

    private static final String HOME_URL = "https://1.tongji.edu.cn/";
    private static final String SCRIPT_URL = "https://1.tongji.edu.cn";
    private static final String ALL4U_URL = "https://all4u.tongji.edu.cn";
    private static final String ALL4U_INDEX_URL =
            "https://all4u.tongji.edu.cn/tj-portal/page/mobile/index";
    private static final String ALL4U_HOME_URL =
            "https://all4u.tongji.edu.cn/tj-portal/page/mobile/home";
    private static final String STAR_URL = "https://star.tongji.edu.cn/app/";
    private static final String WORKBENCH_HOME_URL =
            "https://1.tongji.edu.cn/workbench#tj_home=1";
    private static final String LATEST_RELEASE_API =
            "https://api.github.com/repos/Entiesci/MyTongjiU/releases/latest";

    private static final String MENU_SETTINGS_SCRIPT =
            "(function () {\n" +
            "  'use strict';\n" +
            "  if (window.__tjAppMenuSettingsReady) return;\n" +
            "  window.__tjAppMenuSettingsReady = true;\n" +
            "  var GEAR = '<svg viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"#606266\" aria-hidden=\"true\"><path d=\"M19.14,12.94c0.04,-0.3 0.06,-0.61 0.06,-0.94c0,-0.32 -0.02,-0.64 -0.07,-0.94l2.03,-1.58c0.18,-0.14 0.23,-0.41 0.12,-0.61l-1.92,-3.32c-0.12,-0.22 -0.37,-0.29 -0.59,-0.22l-2.39,0.96c-0.5,-0.38 -1.03,-0.7 -1.62,-0.94L14.4,2.81c-0.04,-0.24 -0.24,-0.41 -0.48,-0.41h-3.84c-0.24,0 -0.43,0.17 -0.47,0.41L9.25,5.35C8.66,5.59 8.12,5.92 7.63,6.29L5.24,5.33c-0.22,-0.08 -0.47,0 -0.59,0.22L2.74,8.87C2.62,9.08 2.66,9.34 2.86,9.48l2.03,1.58C4.84,11.36 4.8,11.69 4.8,12s0.02,0.64 0.07,0.94l-2.03,1.58c-0.18,0.14 -0.23,0.41 -0.12,0.61l1.92,3.32c0.12,0.22 0.37,0.29 0.59,0.22l2.39,-0.96c0.5,0.38 1.03,0.7 1.62,0.94l0.36,2.54c0.05,0.24 0.24,0.41 0.48,0.41h3.84c0.24,0 0.44,-0.17 0.47,-0.41l0.36,-2.54c0.59,-0.24 1.13,-0.56 1.62,-0.94l2.39,0.96c0.22,0.08 0.47,0 0.59,-0.22l1.92,-3.32c0.12,-0.22 0.07,-0.47 -0.12,-0.61L19.14,12.94zM12,15.6c-1.98,0 -3.6,-1.62 -3.6,-3.6s1.62,-3.6 3.6,-3.6s3.6,1.62 3.6,3.6S13.98,15.6 12,15.6z\"/></svg>';\n" +
            "  function addButton() {\n" +
            "    var menusBox = document.querySelector('.edu-menus-box .menus-box');\n" +
            "    if (!menusBox) return;\n" +
            "    if (document.getElementById('tj-app-settings-btn')) return;\n" +
            "    var btn = document.createElement('button');\n" +
            "    btn.id = 'tj-app-settings-btn';\n" +
            "    btn.type = 'button';\n" +
            "    btn.setAttribute('aria-label', '设置');\n" +
            "    btn.innerHTML = GEAR;\n" +
            "    btn.style.cssText = 'position:absolute;top:8px;left:8px;z-index:30;display:flex;align-items:center;justify-content:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#f2f5f9;cursor:pointer;';\n" +
            "    btn.addEventListener('click', function (event) {\n" +
            "      event.stopPropagation();\n" +
            "      if (window.TongjiApp && typeof window.TongjiApp.openSettings === 'function') {\n" +
            "        window.TongjiApp.openSettings();\n" +
            "      }\n" +
            "    });\n" +
            "    menusBox.appendChild(btn);\n" +
            "  }\n" +
            "  function start() {\n" +
            "    addButton();\n" +
            "    var observer = new MutationObserver(addButton);\n" +
            "    observer.observe(document.documentElement, { childList: true, subtree: true });\n" +
            "  }\n" +
            "  if (document.documentElement) { start(); } else { document.addEventListener('DOMContentLoaded', start); }\n" +
            "})();\n";

    private final Map<String, View> navItems = new LinkedHashMap<>();
    private final Map<String, ImageView> navIcons = new LinkedHashMap<>();
    private final Map<String, TextView> navLabels = new LinkedHashMap<>();
    private final Handler navHandler = new Handler(Looper.getMainLooper());
    private boolean navPolling = false;
    private String navActive = "";
    private String currentUrl = "";
    private ImageView navBlur;
    private FrameLayout navBarView;
    private final Handler blurHandler = new Handler(Looper.getMainLooper());
    private boolean blurPolling = false;
    private final Runnable blurPoll = new Runnable() {
        @Override
        public void run() {
            if (!blurPolling) return;
            captureNavBlur();
            blurHandler.postDelayed(this, 700);
        }
    };
    private View refreshBox;
    private long loaderSince = 0;
    private final Runnable navPoll = new Runnable() {
        @Override
        public void run() {
            if (!navPolling || webView == null) return;
            webView.evaluateJavascript(
                    "(function(){var l=document.querySelector('.frame-loader');if(!l)return 0;var cs=getComputedStyle(l);if(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0')return 0;var r=l.getBoundingClientRect();return (r.width>0&&r.height>0)?1:0;})()",
                    value -> {
                        boolean loading = "1".equals(value);
                        if (loading) {
                            if (loaderSince == 0) loaderSince = System.currentTimeMillis();
                            if (refreshBox != null && System.currentTimeMillis() - loaderSince >= 3000) {
                                refreshBox.setVisibility(View.VISIBLE);
                            }
                        } else {
                            loaderSince = 0;
                                        }
                    }
            );
            if (currentUrl.contains("star.tongji.edu.cn")) {
                if (!"hall".equals(navActive)) {
                    navActive = "hall";
                    updateNavActive("hall");
                }
            } else {
                webView.evaluateJavascript(
                        "(window.__tjActiveTab?window.__tjActiveTab():'')",
                        value -> {
                            String key = "";
                            if (value != null && value.length() >= 2 && value.startsWith("\"")) {
                                key = value.substring(1, value.length() - 1);
                            }
                            if (!key.equals(navActive)) {
                                navActive = key;
                                updateNavActive(key);
                            }
                        }
                );
            }
            navHandler.postDelayed(this, 500);
        }
    };

    private WebView webView;
    private ProgressBar progressBar;
    private View errorView;
    private TextView errorText;

    private String userscript = "";
    private boolean injectedAtStart = false;
    private String tabbarScript = "";
    private String all4uScript = "";
    private String starScript = "";
    private static boolean launchFuncConsumed = false;
    private boolean updateDialogShown = false;
    private int appliedNightMode;

    private ValueCallback<Uri[]> filePathCallback;

    private String pendingDownloadUrl;
    private String pendingUserAgent;
    private String pendingContentDisposition;
    private String pendingMimeType;

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
            registerForActivityResult(
                    new ActivityResultContracts.StartActivityForResult(),
                    result -> {
                        if (filePathCallback == null) return;

                        Uri[] results = null;
                        if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                            Intent data = result.getData();
                            ClipData clipData = data.getClipData();
                            if (clipData != null) {
                                List<Uri> uris = new ArrayList<>();
                                for (int i = 0; i < clipData.getItemCount(); i++) {
                                    Uri uri = clipData.getItemAt(i).getUri();
                                    if (uri != null) uris.add(uri);
                                }
                                if (!uris.isEmpty()) {
                                    results = uris.toArray(new Uri[0]);
                                }
                            } else if (data.getData() != null) {
                                results = new Uri[]{data.getData()};
                            }
                        }

                        filePathCallback.onReceiveValue(results);
                        filePathCallback = null;
                    }
            );

    private final ActivityResultLauncher<String> storagePermissionLauncher =
            registerForActivityResult(
                    new ActivityResultContracts.RequestPermission(),
                    granted -> {
                        if (granted && pendingDownloadUrl != null) {
                            startDownload(
                                    pendingDownloadUrl,
                                    pendingUserAgent,
                                    pendingContentDisposition,
                                    pendingMimeType
                            );
                        } else if (!granted) {
                            Toast.makeText(this, "需要存储权限才能保存文件", Toast.LENGTH_LONG).show();
                        }
                        clearPendingDownload();
                    }
            );

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        appliedNightMode = ThemePrefs.getNightMode(this);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        setContentView(R.layout.activity_main);

        View root = findViewById(R.id.root);
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime()
            );
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        boolean dark = isDarkMode();
        controller.setAppearanceLightStatusBars(!dark);
        controller.setAppearanceLightNavigationBars(!dark);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);

        webView = findViewById(R.id.webView);
        progressBar = findViewById(R.id.progressBar);
        errorView = findViewById(R.id.errorView);
        errorText = findViewById(R.id.errorText);

        Button retryButton = findViewById(R.id.retryButton);
        retryButton.setOnClickListener(v -> {
            errorView.setVisibility(View.GONE);
            webView.reload();
        });

        setupNavBar();
        navBlur = findViewById(R.id.navBlur);
        navBarView = findViewById(R.id.navBar);
        refreshBox = findViewById(R.id.refreshBox);
        View.OnClickListener retryLoad = v -> {
            if (refreshBox != null) refreshBox.setVisibility(View.GONE);
            loaderSince = 0;
            if (webView != null) webView.reload();
        };
        if (refreshBox != null) refreshBox.setOnClickListener(retryLoad);
        View refreshButton = findViewById(R.id.refreshButton);
        if (refreshButton != null) refreshButton.setOnClickListener(retryLoad);
        View refreshTip = findViewById(R.id.refreshTip);
        if (refreshTip != null) refreshTip.setOnClickListener(retryLoad);
        configureWebView();
        injectUserscript();
        injectTabbar();
        injectAll4uScript();
        injectStarScript();
        String openUrl = getIntent().getStringExtra("open_url");
        if ("sched".equals(getIntent().getStringExtra("open_tab"))) {
            openUrl = "file:///android_asset/sched.html";
        }
        webView.loadUrl(TextUtils.isEmpty(openUrl)
                ? "file:///android_asset/func.html"
                : openUrl);
        checkForUpdatesOnLaunch();

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    finish();
                }
            }
        });
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(false);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);

        if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(settings, true);
        }

        // 去掉 Android WebView 默认 UA 中的 "; wv"，减少站点对 WebView 的识别。
        String userAgent = settings.getUserAgentString();
        if (userAgent != null) {
            settings.setUserAgentString(userAgent.replace("; wv", ""));
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new AppBridge(), "TongjiApp");

        webView.setBackgroundColor(ContextCompat.getColor(this, R.color.app_background));
        webView.setWebViewClient(new TongjiWebViewClient());
        webView.setWebChromeClient(new TongjiWebChromeClient());
        webView.setDownloadListener((url, userAgentString, contentDisposition, mimeType, contentLength) -> {
            if (url == null || !url.startsWith("http")) {
                return;
            }

            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                    && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)
                    != PackageManager.PERMISSION_GRANTED) {
                pendingDownloadUrl = url;
                pendingUserAgent = userAgentString;
                pendingContentDisposition = contentDisposition;
                pendingMimeType = mimeType;
                storagePermissionLauncher.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE);
                return;
            }

            startDownload(url, userAgentString, contentDisposition, mimeType);
        });
    }

    private void injectUserscript() {
        userscript = loadAsset("tongji-mobile.user.js");
        if (userscript.isEmpty()) {
            return;
        }

        try {
            WebViewCompat.addDocumentStartJavaScript(
                    webView,
                    userscript,
                    Collections.singleton(SCRIPT_URL)
            );
            injectedAtStart = true;
        } catch (Throwable ignored) {
            // 旧版 WebView 不支持 addDocumentStartJavaScript 时，在 onPageFinished 中兜底注入。
            injectedAtStart = false;
        }
    }

    private void injectTabbar() {
        tabbarScript = loadAsset("tongji-tabbar.user.js");
        if (tabbarScript.isEmpty()) return;
        try {
            WebViewCompat.addDocumentStartJavaScript(
                    webView,
                    tabbarScript,
                    Collections.singleton(SCRIPT_URL)
            );
        } catch (Throwable ignored) {
            // 旧版 WebView 兜底在 onPageFinished 注入
        }
    }

    private void injectAll4uScript() {
        all4uScript = loadAsset("all4u-func-menu.user.js");
        if (all4uScript.isEmpty()) return;
        try {
            WebViewCompat.addDocumentStartJavaScript(
                    webView,
                    all4uScript,
                    Collections.singleton(ALL4U_URL)
            );
        } catch (Throwable ignored) {
            // 旧版 WebView 兜底在 onPageFinished 注入
        }
    }

    private void injectStarScript() {
        starScript = loadAsset("star-tabbar.user.js");
        if (starScript.isEmpty()) return;
        try {
            WebViewCompat.addDocumentStartJavaScript(
                    webView,
                    starScript,
                    Collections.singleton("https://star.tongji.edu.cn")
            );
        } catch (Throwable ignored) {
            // 旧版 WebView 兜底在 onPageFinished 注入
        }
    }

    private void injectMenuSettingsButton() {
        try {
            WebViewCompat.addDocumentStartJavaScript(
                    webView,
                    MENU_SETTINGS_SCRIPT,
                    Collections.singleton(SCRIPT_URL)
            );
        } catch (Throwable ignored) {
            // 旧版 WebView 不支持时，在页面加载完成后注入。
            webView.evaluateJavascript(MENU_SETTINGS_SCRIPT, null);
        }
    }

    private class AppBridge {
        @JavascriptInterface
        public void openSettings() {
            runOnUiThread(() ->
                    startActivity(new Intent(MainActivity.this, SettingsActivity.class))
            );
        }

        @JavascriptInterface
        public boolean consumeLaunchFunc() {
            if (launchFuncConsumed) return false;
            launchFuncConsumed = true;
            return true;
        }

        @JavascriptInterface
        public void saveScheduleCache(String json) {
            ScheduleCache.save(MainActivity.this, json);
            TodayWidgetProvider.refreshAll(MainActivity.this);
        }

        @JavascriptInterface
        public void httpRequest(String method, String url, String body, String requestId) {
            new Thread(() -> {
                int status = 0;
                String text = "";
                HttpURLConnection conn = null;
                try {
                    conn = (HttpURLConnection) new URL(url).openConnection();
                    conn.setRequestMethod("GET".equalsIgnoreCase(method) ? "GET" : "POST");
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(20000);
                    conn.setRequestProperty("Accept", "application/json");
                    String cookie = CookieManager.getInstance().getCookie(url);
                    if (!TextUtils.isEmpty(cookie)) {
                        conn.setRequestProperty("Cookie", cookie);
                    }
                    if (body != null && !body.isEmpty()) {
                        conn.setDoOutput(true);
                        conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                        try (OutputStream os = conn.getOutputStream()) {
                            os.write(body.getBytes(StandardCharsets.UTF_8));
                        }
                    }
                    status = conn.getResponseCode();
                    InputStream input = status >= 200 && status < 300
                            ? conn.getInputStream()
                            : conn.getErrorStream();
                    if (input != null) {
                        try (BufferedReader reader = new BufferedReader(
                                new InputStreamReader(input, StandardCharsets.UTF_8))) {
                            StringBuilder builder = new StringBuilder();
                            String line;
                            while ((line = reader.readLine()) != null) {
                                builder.append(line);
                            }
                            text = builder.toString();
                        }
                    }
                } catch (Exception ignored) {
                    status = 0;
                    text = "";
                } finally {
                    if (conn != null) conn.disconnect();
                }
                final int finalStatus = status;
                final String finalText = text;
                runOnUiThread(() -> {
                    if (webView == null) return;
                    String js = "window.__tjAppHttp && window.__tjAppHttp(" +
                            JSONObject.quote(requestId) + "," +
                            finalStatus + "," +
                            JSONObject.quote(finalText) + ");";
                    webView.evaluateJavascript(js, null);
                });
            }).start();
        }
    }

    private void checkForUpdatesOnLaunch() {
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                URL url = new URL(LATEST_RELEASE_API);
                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(8000);
                connection.setRequestProperty("Accept", "application/vnd.github+json");
                connection.setRequestProperty("User-Agent", "MyTongjiU-Android");
                if (connection.getResponseCode() != 200) return;

                String body = readStream(connection.getInputStream());
                JSONObject release = new JSONObject(body);
                String tag = release.optString("tag_name", "").trim();
                String htmlUrl = "https://entiesci.github.io/MyTongjiU/";
                String releaseBody = release.optString("body", "").trim();
                String latestVersion = tag.replaceFirst("^[vV]", "");
                String currentVersion = getAppVersion();
                if (compareVersions(latestVersion, currentVersion) <= 0) return;

                runOnUiThread(() -> {
                    if (updateDialogShown || isFinishing()) return;
                    updateDialogShown = true;
                    String message = releaseBody.isEmpty()
                            ? getString(R.string.update_found_message)
                            : releaseBody + "\n\n" + getString(R.string.update_found_message);
                    new AlertDialog.Builder(MainActivity.this)
                            .setTitle(getString(R.string.update_found_title, latestVersion))
                            .setMessage(message)
                            .setPositiveButton(R.string.go_download, (dialog, which) -> {
                                if (!htmlUrl.isEmpty()) {
                                    try {
                                        startActivity(new Intent(
                                                Intent.ACTION_VIEW,
                                                Uri.parse(htmlUrl)
                                        ));
                                    } catch (Exception ignored) {
                                    }
                                }
                            })
                            .setNegativeButton(R.string.cancel, null)
                            .show();
                });
            } catch (Exception ignored) {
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

    private String getAppVersion() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "0";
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

    /** 取 WebView 底部一条（tabbar 覆盖区域）截图并模糊，作为亚克力背景。 */
    private void captureNavBlur() {
        try {
            if (webView == null || navBlur == null || navBarView == null) return;
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
            int w = webView.getWidth();
            int h = webView.getHeight();
            int barH = navBarView.getHeight();
            if (w <= 0 || h <= 0 || barH <= 0) return;
            int top = Math.max(0, h - barH);
            int[] loc = new int[2];
            webView.getLocationInWindow(loc);
            Rect src = new Rect(loc[0], loc[1] + top, loc[0] + w, loc[1] + h);
            Bitmap raw = Bitmap.createBitmap(w, h - top, Bitmap.Config.ARGB_8888);
            PixelCopy.request(getWindow(), src, raw, result -> {
                if (result != PixelCopy.SUCCESS) return;
                Bitmap blurred = blurAndScale(raw);
                if (blurred != null && navBlur != null) navBlur.setImageBitmap(blurred);
            }, blurHandler);
        } catch (Throwable ignored) {
        }
    }

    private static Bitmap blurAndScale(Bitmap raw) {
        try {
            int sw = 40;
            int sh = Math.max(3, Math.round(sw * (float) raw.getHeight() / raw.getWidth()));
            Bitmap small = Bitmap.createScaledBitmap(raw, sw, sh, true);
            int[] px = new int[sw * sh];
            small.getPixels(px, 0, sw, 0, 0, sw, sh);
            for (int pass = 0; pass < 2; pass++) {
                px = boxBlur(px, sw, sh, 2);
            }
            Bitmap small2 = Bitmap.createBitmap(px, sw, sh, Bitmap.Config.ARGB_8888);
            return Bitmap.createScaledBitmap(small2, raw.getWidth(), raw.getHeight(), true);
        } catch (Throwable t) {
            return null;
        }
    }

    private static int[] boxBlur(int[] src, int w, int h, int r) {
        int[] tmp = new int[w * h];
        int[] out = new int[w * h];
        int div = 2 * r + 1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int a = 0, rr = 0, g = 0, b = 0;
                for (int dx = -r; dx <= r; dx++) {
                    int xx = Math.min(w - 1, Math.max(0, x + dx));
                    int c = src[y * w + xx];
                    a += (c >>> 24);
                    rr += (c >> 16) & 0xff;
                    g += (c >> 8) & 0xff;
                    b += c & 0xff;
                }
                tmp[y * w + x] = ((a / div) << 24) | ((rr / div) << 16) | ((g / div) << 8) | (b / div);
            }
        }
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int a = 0, rr = 0, g = 0, b = 0;
                for (int dy = -r; dy <= r; dy++) {
                    int yy = Math.min(h - 1, Math.max(0, y + dy));
                    int c = tmp[yy * w + x];
                    a += (c >>> 24);
                    rr += (c >> 16) & 0xff;
                    g += (c >> 8) & 0xff;
                    b += c & 0xff;
                }
                out[y * w + x] = ((a / div) << 24) | ((rr / div) << 16) | ((g / div) << 8) | (b / div);
            }
        }
        return out;
    }

    private void setupNavBar() {
        String[] keys = {"home", "hall", "func", "sched", "onesys"};
        int[] itemIds = {
                R.id.navHome, R.id.navHall, R.id.navFunc, R.id.navSched, R.id.navOne
        };
        int[] iconIds = {
                R.id.navHomeIcon, R.id.navHallIcon, R.id.navFuncIcon,
                R.id.navSchedIcon, R.id.navOneIcon
        };
        int[] labelIds = {
                R.id.navHomeLabel, R.id.navHallLabel, R.id.navFuncLabel,
                R.id.navSchedLabel, R.id.navOneLabel
        };
        for (int i = 0; i < keys.length; i++) {
            final String key = keys[i];
            View item = findViewById(itemIds[i]);
            navItems.put(key, item);
            navIcons.put(key, findViewById(iconIds[i]));
            navLabels.put(key, findViewById(labelIds[i]));
            item.setOnClickListener(v -> onNavClick(key));
        }
        updateNavActive("");
    }

    private void onNavClick(String key) {
        if (webView == null) return;
        if ("home".equals(key)) {
            webView.loadUrl(ALL4U_INDEX_URL);
        } else if ("hall".equals(key)) {
            webView.loadUrl(STAR_URL);
        } else if ("onesys".equals(key)) {
            webView.loadUrl(WORKBENCH_HOME_URL);
        } else if ("func".equals(key)) {
            webView.loadUrl("file:///android_asset/func.html");
        } else if ("sched".equals(key)) {
            webView.loadUrl("file:///android_asset/sched.html");
        }
    }

    private void scheduleNavRefresh() {
        navHandler.removeCallbacks(navPoll);
        navHandler.postDelayed(navPoll, 250);
    }

    private void updateNavActive(String activeKey) {
        int active = ContextCompat.getColor(this, R.color.nav_active);
        int inactive = ContextCompat.getColor(this, R.color.nav_inactive);
        for (String key : navItems.keySet()) {
            boolean on = key.equals(activeKey);
            ImageView icon = navIcons.get(key);
            TextView label = navLabels.get(key);
            if (icon != null) icon.setColorFilter(on ? active : inactive);
            if (label != null) label.setTextColor(on ? active : inactive);
        }
    }

    private String loadAsset(String name) {
        try (InputStream input = getAssets().open(name);
             BufferedReader reader = new BufferedReader(
                     new InputStreamReader(input, StandardCharsets.UTF_8))) {
            StringBuilder builder = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                builder.append(line).append('\n');
            }
            return builder.toString();
        } catch (Exception e) {
            return "";
        }
    }

    private void startDownload(
            String url,
            String userAgent,
            String contentDisposition,
            String mimeType
    ) {
        try {
            String fileName = URLUtil.guessFileName(url, contentDisposition, mimeType);
            if (TextUtils.isEmpty(fileName)) {
                fileName = "download.bin";
            }

            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            String cookie = CookieManager.getInstance().getCookie(url);
            if (!TextUtils.isEmpty(cookie)) {
                request.addRequestHeader("Cookie", cookie);
            }
            if (!TextUtils.isEmpty(userAgent)) {
                request.addRequestHeader("User-Agent", userAgent);
            }
            if (!TextUtils.isEmpty(mimeType)) {
                request.setMimeType(mimeType);
            }

            request.setTitle(fileName);
            request.setDescription("正在下载");
            request.setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
            );
            request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);

            DownloadManager manager = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager != null) {
                manager.enqueue(request);
                Toast.makeText(
                        this,
                        getString(R.string.download_started, fileName),
                        Toast.LENGTH_LONG
                ).show();
            }
        } catch (Exception e) {
            Toast.makeText(this, "下载失败：" + e.getMessage(), Toast.LENGTH_LONG).show();
        }
    }

    private void clearPendingDownload() {
        pendingDownloadUrl = null;
        pendingUserAgent = null;
        pendingContentDisposition = null;
        pendingMimeType = null;
    }

    private void openExternal(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "没有可打开此链接的应用", Toast.LENGTH_SHORT).show();
        }
    }

    private boolean isTongjiHost(String host) {
        return host != null
                && (host.equals("tongji.edu.cn") || host.endsWith(".tongji.edu.cn"));
    }

    private class TongjiWebViewClient extends WebViewClient {

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String scheme = uri.getScheme();
            String host = uri.getHost();

            if ("http".equals(scheme) || "https".equals(scheme)) {
                if (isTongjiHost(host)) {
                    return false;
                }
                openExternal(uri);
                return true;
            }

            if ("mailto".equals(scheme) || "tel".equals(scheme) || "intent".equals(scheme)) {
                openExternal(uri);
                return true;
            }

            return false;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            progressBar.setVisibility(View.GONE);
            currentUrl = url == null ? "" : url;
            if (currentUrl.contains("star.tongji.edu.cn")) {
                navActive = "hall";
                updateNavActive("hall");
            }
            scheduleNavRefresh();

            if (!injectedAtStart && !userscript.isEmpty()) {
                view.evaluateJavascript(userscript, null);
            }
            if (url != null && url.startsWith(ALL4U_URL) && !all4uScript.isEmpty()) {
                view.evaluateJavascript(all4uScript, null);
            }
            if (url != null && url.contains("star.tongji.edu.cn") && !starScript.isEmpty()) {
                view.evaluateJavascript(starScript, null);
            }
            if (url != null && url.startsWith("file:///android_asset/") && !all4uScript.isEmpty()) {
                view.evaluateJavascript(all4uScript, null);
                if (url.endsWith("func.html")) {
                    view.evaluateJavascript(
                            "setTimeout(function(){if(window.__tjToggleFunc)window.__tjToggleFunc();},200);",
                            null
                    );
                } else if (url.endsWith("sched.html")) {
                    view.evaluateJavascript(
                            "setTimeout(function(){if(window.__tjToggleSched)window.__tjToggleSched();},200);",
                            null
                    );
                }
            }
            if (url != null && url.startsWith(SCRIPT_URL) && !tabbarScript.isEmpty()) {
                view.evaluateJavascript(tabbarScript, null);
            }
        }

        @Override
        public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error
        ) {
            super.onReceivedError(view, request, error);
            if (request.isForMainFrame()) {
                progressBar.setVisibility(View.GONE);
                errorText.setText(getString(R.string.load_failed));
                errorView.setVisibility(View.VISIBLE);
            }
        }
    }

    private class TongjiWebChromeClient extends WebChromeClient {

        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            super.onProgressChanged(view, newProgress);
            progressBar.setProgress(newProgress);
            if (newProgress >= 100) {
                progressBar.setVisibility(View.GONE);
            } else {
                progressBar.setVisibility(View.VISIBLE);
            }
        }

        @Override
        public boolean onShowFileChooser(
                WebView webView,
                ValueCallback<Uri[]> callback,
                FileChooserParams fileChooserParams
        ) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(null);
            }
            filePathCallback = callback;

            Intent intent = fileChooserParams.createIntent();
            if (fileChooserParams.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            }

            try {
                fileChooserLauncher.launch(intent);
            } catch (ActivityNotFoundException e) {
                filePathCallback = null;
                Toast.makeText(MainActivity.this, "无法打开文件选择器", Toast.LENGTH_SHORT).show();
                return false;
            }
            return true;
        }

        @Override
        public boolean onCreateWindow(
                WebView view,
                boolean isDialog,
                boolean isUserGesture,
                Message resultMsg
        ) {
            // 站内 target="_blank" / window.open 尽量在当前 WebView 中打开。
            WebView popup = new WebView(MainActivity.this);
            popup.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                    view.loadUrl(request.getUrl().toString());
                    popup.destroy();
                    return true;
                }
            });

            WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
            transport.setWebView(popup);
            resultMsg.sendToTarget();
            return true;
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String openUrl = intent.getStringExtra("open_url");
        if ("sched".equals(intent.getStringExtra("open_tab"))) {
            openUrl = "file:///android_asset/sched.html";
        }
        if (!TextUtils.isEmpty(openUrl) && webView != null) {
            webView.loadUrl(openUrl);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        int currentMode = ThemePrefs.getNightMode(this);
        if (currentMode != appliedNightMode) {
            appliedNightMode = currentMode;
            recreate();
            return;
        }
        if (webView != null) webView.onResume();
        TodayWidgetProvider.refreshAll(this);
        navPolling = true;
        navHandler.removeCallbacks(navPoll);
        navHandler.post(navPoll);
        blurPolling = true;
        blurHandler.removeCallbacks(blurPoll);
        blurHandler.postDelayed(blurPoll, 300);
    }

    private boolean isDarkMode() {
        int mask = getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK;
        return mask == Configuration.UI_MODE_NIGHT_YES;
    }

    @Override
    protected void onPause() {
        super.onPause();
        blurPolling = false;
        blurHandler.removeCallbacks(blurPoll);
        navPolling = false;
        navHandler.removeCallbacks(navPoll);
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onDestroy() {
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        if (webView != null) {
            webView.stopLoading();
            webView.setWebChromeClient(null);
            webView.setWebViewClient(null);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
