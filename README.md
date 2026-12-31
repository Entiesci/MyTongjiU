# 我的同济大学 Android App

基于 **Android WebView + 注入 userscript** 的移动端外壳，用于在独立 App 中访问 `https://1.tongji.edu.cn/` 并应用手机端适配脚本。

> 标准 Android WebView 不支持 Chrome 扩展，因此这里不是加载 Tampermonkey 扩展，而是把现有 userscript 直接注入页面，功能等价。

## 当前状态

- 包名：`com.example.tongjimobile`
- App 名称：我的同济大学
- 版本：`3.2.0`
- `minSdk`：26
- `targetSdk`：36
- `compileSdk`：37
- 注入脚本：1 系统适配 `2.2.1`、1 系统底部导航 `1.5.7`（内置日程/校历）、移动门户（功能/日程）`2.7.7`
- 设置（我的）页顶部改为蓝色；项目信息分别显示三个注入脚本的版本号
- 入口地址：`https://1.tongji.edu.cn/`（启动后自动打开“功能”菜单作为首页）

已构建好的调试 APK：

```text
app/build/outputs/apk/debug/app-debug.apk
```

已在 Android API 37 模拟器上完成安装和启动冒烟测试，App 可正常打开并显示同济统一身份认证登录页。

## 已实现功能

- WebView 加载同济教学系统
- 在 `document_start` 注入 1 系统适配、1 系统底部导航和 all4u 移动门户脚本
- App 启动后自动打开“功能”菜单（1 系统菜单）作为首页
- 原生底部导航栏 5 项：门户 / 卓越星 / 功能 / 日程 / 1 系统（原“大厅”应用已并入功能页），取代网页内 tabbar
- 功能页与日程页均为自建全屏页面（不再使用 1 系统旧菜单与左右滑动开合）
- 移动门户子页面（无站点自带 tabbar 的页面）由脚本注入同一套底部导航
- 保留用户脚本中的全部手机端适配：
  - 图标矩阵菜单
  - 通知全屏详情、毛玻璃标题栏
  - 校历、培养方案表格/图片横向滑动
  - 课表、消息面板、快捷访问等适配
  - 手势打开/关闭菜单
- 处理同济域名内跳转，非同济链接交给系统浏览器
- 处理登录 Cookie、DOM Storage
- 处理 `target="_blank"` / `window.open`
- 处理文件上传（系统文件选择器）
- 处理附件下载（DownloadManager，自动携带 Cookie）
- 返回键支持 WebView 后退
- 适配 Android 状态栏/导航栏 Insets
- 菜单浮层左上角齿轮按钮打开设置页（由 App 注入，不影响篡改猴脚本）
- “我的”页（合并原设置页）：顶部显示同济 logo，含用户信息（姓名/学号/学院）、项目信息、外观、更新；个人中心入口可打开移动门户“我的”页
- 1 系统与移动门户“功能”页的“我的”入口在 App 内直接打开该页面
- 设置页支持外观切换：亮色 / 暗色 / 跟随系统
- WebView 支持系统自动暗化（algorithmic darkening）
- 设置页支持检查更新（GitHub Releases）
- 每次启动 App 时自动检查更新，有新版本时弹窗提示（可直接前往下载）
- App 通过 JS Bridge 在网页菜单左上角注入设置按钮

## 在 Android Studio 中打开

1. 用 Android Studio 打开 `MyTongjiU` 目录。
2. 等待 Gradle Sync。
3. 连接手机或启动模拟器。
4. 点击 Run。

项目使用 Gradle Wrapper，Android Studio 会自动处理 Gradle 版本。

## 命令行构建

Windows：

```powershell
cd MyTongjiU
.\gradlew.bat assembleDebug
```

macOS / Linux：

```bash
cd MyTongjiU
./gradlew assembleDebug
```

APK 输出：

```text
app/build/outputs/apk/debug/app-debug.apk
```

## 更新注入脚本

当前注入的是：

```text
app/src/main/assets/tongji-mobile.user.js
```

每次更新 userscript 后，把它复制到该路径，重新构建即可：

```bash
cp ../tongji-mobile-all-in-one.user.js app/src/main/assets/tongji-mobile.user.js
```

> 注意：如果脚本依赖 Tampermonkey 的 `GM_*` API，需要先改成纯 DOM 实现；当前脚本没有使用 GM API。

## 目录结构

```text
tongji-android/
├─ app/
│  ├─ build.gradle.kts
│  └─ src/main/
│     ├─ AndroidManifest.xml
│     ├─ assets/tongji-mobile.user.js
│     ├─ java/com/example/tongjimobile/MainActivity.java
│     └─ res/
├─ build.gradle.kts
├─ settings.gradle.kts
├─ gradle.properties
└─ gradlew / gradlew.bat
```

## 关键实现说明

### userscript 注入

使用 AndroidX WebKit：

```java
WebViewCompat.addDocumentStartJavaScript(
    webView,
    userscript,
    Collections.singleton("https://1.tongji.edu.cn")
);
```

如果旧版系统 WebView 不支持该 API，会退回在 `onPageFinished` 中用 `evaluateJavascript` 注入。

### 登录

- 允许 `*.tongji.edu.cn` 在 WebView 内打开
- 非同济链接用系统浏览器打开
- 使用 `CookieManager` 持久化 Cookie
- 开启 DOM Storage 和数据库存储
- 同济 SSO 回跳会使用 `http://1.tongji.edu.cn/ssologin?...`，因此 `network_security_config.xml` 对 `*.tongji.edu.cn` 单独放开了明文 HTTP；其他域名仍然禁止明文

### 下载

- 使用 `DownloadManager`
- 自动带上当前页面的 Cookie 和 User-Agent
- 下载到系统“下载”目录
- Android 9 及以下会申请存储权限

### 文件上传

- 实现 `WebChromeClient.onShowFileChooser`
- 使用系统文件选择器，支持多选

## 已知限制

1. **Android WebView 不支持 Chrome 扩展**。本项目通过注入脚本实现等价功能，不是加载 `.crx` 扩展。
2. 若 SSO 登录使用第三方域名，可能需要把该域名加入 `isTongjiHost()` 允许列表。
3. `blob:` 下载地址无法直接交给 `DownloadManager`，如有需要要单独用 JS 转 base64/Blob 处理。
4. 调试版 APK 使用默认 debug 签名，正式分发前需要配置 release keystore。
5. 页面内部弹窗、复杂 `window.open` 行为可能因站点实现不同需要进一步适配。
6. 上架应用商店前需确认学校相关使用规范和隐私政策。
7. “检查更新”读取 GitHub Releases；仓库尚未发布 Release 时会提示“暂未发布可用版本”。发布新版本时需要在 GitHub 创建 Release，并把版本号写入 tag，例如 `v1.1.0`。
8. WebView 自动暗化由系统 WebView 的 algorithmic darkening 实现，部分网页元素可能不是完美深色；如需要可后续在 userscript 中补深色 CSS。

## 调试

连接手机后，在电脑 Chrome/Edge 打开：

```text
chrome://inspect
```

找到 `com.example.tongjimobile` 的 WebView 即可调试页面和注入脚本。
