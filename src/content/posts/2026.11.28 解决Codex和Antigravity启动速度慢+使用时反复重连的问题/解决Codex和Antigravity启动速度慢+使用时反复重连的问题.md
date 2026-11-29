---
title: 解决 Codex 和 Antigravity 启动慢、反复重连的问题
published: 2026-11-28
description: 在 Windows 和 macOS 上为 Codex 和 Antigravity 配置本地代理，解决客户端启动慢、使用时反复重连的问题。
tags: [Codex, Antigravity]
category: 教程
lang: zh-CN
---

Codex 和 Google Antigravity 启动慢，或使用时反复重连，可以先试试在代理软件中开启 TUN 模式。如果电脑无法顺利开启 TUN 模式，可以让客户端通过代理软件的本地端口连接。下面分别介绍 Windows 和 macOS 的设置步骤。

## 查看本地代理端口

以 Clash Verge 为例，打开「设置」，找到代理端口。下图中的端口是 **7897**。使用其他代理软件时，也可以先在软件设置里查找端口。

![Clash Verge 设置中的代理端口 7897](<./Pasted image 20261129101227.png>)

下文代码块里的 `你自己的端口` 都要替换成实际的端口数字。

## Codex

Windows 和 macOS 都是在用户目录下的 `.codex` 文件夹中添加 `.env` 文件。

### Windows

1. 打开 C 盘，依次进入「用户」或「Users」→ 你的用户名 → `.codex`。

   ![Windows 用户目录中的 .codex 文件夹](<./Pasted image 20261129102924.png>)

2. 在 `.codex` 文件夹的空白处右键，选择「新建」→「文本文档」。打开新建的文件，填入以下内容。

   ```dotenv
   HTTP_PROXY=http://127.0.0.1:你自己的端口
   HTTPS_PROXY=http://127.0.0.1:你自己的端口
   NO_PROXY=localhost,127.0.0.1,::1
   ```

   ![Windows 上填写代理端口后的 .env 文件示例](<./Pasted image 20261129160227.png>)

3. 按 `Ctrl + S` 保存，回到 `.codex` 文件夹，将「新建文本文档.txt」重命名为 `.env`。确认文件名是 `.env`。

### macOS

1. 打开终端，运行以下命令，在访达中打开 `.codex` 文件夹。

   ```bash
   open ~/.codex
   ```

2. 如果安装了「超级右键」，可以在访达中选择「新建」→「TXT」。也可以在终端运行以下命令。

   ```bash
   touch ~/.codex/1.txt
   ```

   如果访达里没有显示 `.txt` 扩展名，打开「访达」→「设置」→「高级」，勾选「显示所有文件扩展名」。

   ![访达中显示所有文件扩展名的设置](<./Pasted image 20261129104630.png>)

3. 打开新建的文本文件，填入以下内容。

   ```dotenv
   HTTP_PROXY=http://127.0.0.1:你自己的端口
   HTTPS_PROXY=http://127.0.0.1:你自己的端口
   NO_PROXY=localhost,127.0.0.1,::1
   ```

   ![macOS 上填写代理端口后的 .env 文件示例](<./Pasted image 20261129105032.png>)

4. 按 `Command + S` 保存，回到 `.codex` 文件夹，将文本文件重命名为 `.env`。

## Antigravity

Antigravity 可以通过启动脚本设置代理。Windows 使用批处理文件，macOS 使用系统自带的 Automator（自动操作）。

### Windows

#### 创建启动脚本

1. 在任意位置新建名为 `Antigravity` 的文件夹。我用的是自己的软件存放目录 `D:\Program Files`。
2. 进入该文件夹，新建并打开一个文本文档，粘贴下面的脚本。

   ```bat
   @echo off
   set "HTTP_PROXY=http://127.0.0.1:你自己的端口"
   set "HTTPS_PROXY=http://127.0.0.1:你自己的端口"
   set "NO_PROXY=localhost,127.0.0.1,::1"
   start "" "软件安装路径" --proxy-server="http://127.0.0.1:你自己的端口"
   exit
   ```

   把 `软件安装路径` 替换成 `Antigravity.exe` 的完整路径。可以按下方「查找 Antigravity.exe 的路径」一节操作。

   ![填入安装路径和代理端口的批处理脚本](<./Pasted image 20261129223628.png>)

3. 按 `Ctrl + S` 保存，关闭文档，再将文件重命名为 `antigravity.bat`。以后用这个批处理文件启动 Antigravity。

#### 创建桌面快捷方式（可选）

右键点击 `antigravity.bat`，选择「发送到」→「桌面快捷方式」。如果想换成 Antigravity 的图标，右键点击桌面快捷方式，选择「属性」→「更改图标」，然后选取 `Antigravity.exe`。

![Windows 桌面快捷方式更换图标前后对比](<./Pasted image 20261129224123.png>)

#### 查找 Antigravity.exe 的路径

1. 按 `Win` 键，搜索「Antigravity」，右键点击搜索结果，选择「打开文件位置」。

   ![从 Windows 搜索结果打开 Antigravity 的文件位置](<./Pasted image 20261129162032.png>)

2. 此时打开的是快捷方式所在的文件夹。右键点击其中的 Antigravity 快捷方式，再选一次「打开文件所在位置」。

   ![从 Antigravity 快捷方式打开实际安装目录](<./Pasted image 20261129222407.png>)

3. 找到 `Antigravity.exe`，右键选择「复制文件地址」。

   ![在安装目录中复制 Antigravity.exe 的文件地址](<./Pasted image 20261129222906.png>)

复制出来的路径自带双引号。粘贴到脚本时，**路径两侧只保留一组双引号**。

### macOS

#### 创建 Automator 启动程序

1. 按 `Command + 空格`，搜索「Automator」，按回车打开。

   ![通过聚焦搜索打开 Automator](<./Pasted image 20261129124408.png>)

2. 按 `Command + N` 新建文稿，选择「应用程序」，点击「选取」。
3. 在左上角搜索 `shell`，把「运行 Shell 脚本」拖到右侧，删掉默认的 `cat`，粘贴以下内容。

   ```bash
   /usr/bin/nohup /usr/bin/env \
     HTTP_PROXY=http://127.0.0.1:你自己的端口 \
     HTTPS_PROXY=http://127.0.0.1:你自己的端口 \
     NO_PROXY=localhost,127.0.0.1,::1 \
     /Applications/Antigravity.app/Contents/MacOS/Antigravity \
     </dev/null >/tmp/antigravity-proxy.log 2>&1 &
   ```

   ![Automator 中配置好的 Shell 脚本](<./Pasted image 20261129125056.png>)

4. 按 `Command + S`，将启动程序保存到「应用程序」（Applications）。取一个与原应用不同的名字，我用的是「Antigravity 哈基米」。

   ![将 Automator 启动程序保存到应用程序文件夹](<./Pasted image 20261129125437.png>)

5. 之后在聚焦里搜索刚才保存的名字，即可打开启动程序。

   ![在聚焦中搜索新建的 Antigravity 启动程序](<./Pasted image 20261129153053.png>)

#### 更换启动程序的图标（可选）

在访达的「应用程序」里找到 Antigravity 和刚保存的启动程序，分别右键选择「显示简介」。

![访达中原版 Antigravity 与新建的启动程序](<./Pasted image 20261129153332.png>)

点击原应用简介窗口左上角的图标，等蓝框出现后，按 `Command + C` 复制。再点击启动程序简介窗口左上角的图标，按 `Command + V` 粘贴。也可以用自己喜欢的图片作为图标。

![在简介窗口中复制 Antigravity 的原应用图标](<./Pasted image 20261129154745.png>)

![使用自定义图片作为启动程序图标的效果](<./Pasted image 20261129155017.png>)

## 最后

聊到一半突然开始重连，最烦的是思路刚接上，又得停下来等。我折腾这一圈，就是想下次打开 Codex 或 Antigravity 的时候，能直接开始干活。

配好之后，Codex 照常打开，Antigravity 记得从刚做好的入口启动。如果你也卡在 TUN 模式这一步，希望这篇能帮你少折腾一会儿。
