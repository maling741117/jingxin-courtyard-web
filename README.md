# 静心小院 · 网页版

这是静心小院的公开网页发行文件，只用于在线游玩。

完整 Godot 源码和编辑资源保存在私有仓库中，不在此仓库公开。

## 在线地址

桌面网页：https://maling741117.github.io/jingxin-courtyard-web/

手机轻量版：https://maling741117.github.io/jingxin-courtyard-web/mobile/

手机页的二维码在 `mobile/qr.png`。`mobile/` 里只有这一版网页文件，不替换根目录的桌面网页，也不包含 Godot 源码。

## 这一版

- 来自私有仓库 `maling741117/jingxin-courtyard` 分支 `cursor/courtyard-fairyland-art-5eb6` 的提交 `045983f3554d762e09aba5b21ecb9e6dd30e52b0`。
- 桌面浏览器（没有触屏、窗口至少约 900×600）会加载已经做好的桌面画面。手机触屏仍使用原来的轻量基线场景，这是源码里原有的判断，这一版没有改玩法。
- 资源包按原来的方式切成 3 MB 一段。完整 `index.pck` 有 237101888 字节，超过 GitHub 单文件 100 MB 限制，所以仓库里只放分段，不放整包。
- 上一版线上提交是 `dfa8f87b5bd7a604867da7e7875901d756143c34`（发布静心小院 1.2.2 手机网页版）。要退回那一版，把本仓库检出到该提交即可。

## 手机使用

1. 打开手机轻量版：https://maling741117.github.io/jingxin-courtyard-web/mobile/
2. 等待网页游戏加载。建议横屏。
3. 根地址仍是桌面网页，资源包大约 226 MB，手机打开会慢很多。

源码与网页发行文件分开保存。
