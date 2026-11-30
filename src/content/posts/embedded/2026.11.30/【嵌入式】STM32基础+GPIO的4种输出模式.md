---
title: 【嵌入式】STM32 基础与 GPIO 的 4 种输出模式
published: 2026-11-30
description: 从零梳理 STM32F103C8T6 型号命名与引脚分布，详解 GPIO 的 4 种输出模式、最大输出速度，并通过 PC13 LED 闪灯实验对比开漏与推挽输出。
tags: [嵌入式, STM32]
category: 嵌入式
series: STM32 学习笔记
seriesOrder: 1
draft: false
lang: zh-CN
slug: stm32-gpio-output-modes
---

从今天起，我开始更新嵌入式学习相关的内容。本人有一些 C 语言的基础，也玩过 Arduino、51、STM32 等板子，但一直不太清楚底层原理，所以这次学习是为了夯实原理基础，为未来找嵌入式相关工作做准备。由于 Arduino 太玩具，51 上过课但太老，所以我选择 STM32 作为学习板开始学习。学习视频我选择的是b站“铁头山羊”老师的视频，相比于江协科技，对无电路基础的我来说会更易懂一些。

## 准备

### 一、认识 STM32

我使用的是市面上最常见的 **STM32F103C8T6**，其命名各部分含义如下：

| 字段 | 含义 |
| :---: | --- |
| `STM32` | 由 ST 公司生产的 32 位单片机的总称 |
| `F` | F 系列（主流、高性价比） |
| `F1` | Cortex-M3 内核，72 MHz 主频 |
| `F103` | 具体型号 |
| `C8T6` | 规格参数（见下方细分） |
| `C` | 引脚数量：48 个引脚 |
| `8` | Flash 容量：`8` = 64 Kbytes（类似于内存条） |
| `T` | 封装类型：LQFP |
| `6` | 温度范围：`6` = -40 ~ 85 ℃ |

### 二、STM32 的引脚分布

#### 1. 引脚分布

![STM32F103C8T6 引脚分布图](./01-stm32f103c8t6-pinout.png)

#### 2. 引脚编号规则

一般规则：芯片表面圆点附近的是 1 脚，编号按**逆时针**递增，如上图所示。

#### 3. 特殊引脚的规则和作用

| 引脚编号 | 引脚名称 | 作用 |
| :---: | :---: | --- |
| 9、24、36、48 | `VDD` | 供电正极（接 3.3V） |
| 8、23、35、47 | `VSS` | 接地（0V） |
| 7 | `NRST` | 复位（接 STM32 板子上的复位按钮） |
| 1 | `VBAT` | 备用电池（接纽扣电池，当 `VDD`/`VSS` 主电源断电后，由纽扣电池给 STM32 供电） |
| 44 | `BOOT0` | 启动模式选择（对应板子上的跳帽，在左边时为低电平，在右边时为高电平） |

#### 4. 普通引脚的命名规则

以字母作为组编号（每组最多有 16 个引脚），以数字作为引脚编号：

- **GPIOA**：`PA0`、`PA1`、`PA2`、…、`PA15`
- **GPIOB**：`PB0`、`PB1`、`PB2`、…、`PB15`
- **GPIOC**：`PC13`、`PC14`、`PC15`
- **GPIOD**：`PD0`、`PD1`

## GPIO

![Cortex-M3 内核与 GPIO 外设关系示意图](./02-cortex-m3-gpio-overview.png)

可以把芯片结构类比为人体：**Cortex-M3** 相当于大脑，4 个 **GPIO 片上外设**相当于手，而具体的**引脚**就相当于手指。

### 一、GPIO 的 4 种输出模式

![GPIO 输出结构示意图](./03-gpio-output-structure.png)

GPIO 共有 4 种输出模式，可以整理为下面这张表格：

| | 推挽 | 开漏 |
| :---: | :---: | :---: |
| **通用** | 通用输出推挽 | 通用输出开漏 |
| **复用** | 复用输出推挽 | 复用输出开漏 |

所以，只要分别理解「通用」「复用」「推挽」「开漏」这四个概念，就能明白这 4 种模式的含义。

#### 推挽（Push & Pull）

- **推（Push）——向外推电流**：代码里写 `1`，P-MOS 闭合、N-MOS 断开，IO 引脚直接连接到 3.3V 电源。电流从芯片内部顺着引脚往外推出去，此时引脚呈**高电平**。

![推挽输出高电平（推电流）示意图](./04-push-pull-high.png)

- **挽（Pull）——从外部向里拉电流**：代码里写 `0`，P-MOS 断开、N-MOS 闭合，此时 IO 引脚直接连接到 `VSS` 接地。外部电流会被拉进引脚流向地，此时引脚呈**低电平**。

![推挽输出低电平（拉电流）示意图](./05-push-pull-low.png)

> [!WARNING]
> 两个 MOS 管只能交替工作，**不能同时闭合**，否则 `VDD` 与 `VSS` 直接导通导致电源短路，会瞬间烧毁引脚。

#### 开漏（Open-Drain）

开漏就是把推挽模式中的 P-MOS 管彻底断开不用，只保留 N-MOS 管，因此**只能主动输出低电平**：

- 代码写 `0` 时：N-MOS 闭合，输出低电平（与推挽模式一样）。
- 代码写 `1` 时：N-MOS 断开，引脚悬空，呈**高阻抗**状态。

#### 通用

控制权在 **CPU**（即自己写的代码）手上。想要高电平，代码里就写「输出 1」；想要低电平，代码里就写「输出 0」。

![通用输出模式控制路径示意图](./06-general-purpose-path.png)

![CPU 直接控制引脚高低电平示意图](./07-general-purpose-cpu-io.png)

#### 复用

控制权在**其他片上外设**手上，例如定时器、串口、I2C 等。

![复用输出模式控制路径示意图](./08-alternate-function-path.png)

![片上外设（串口模块）控制引脚输出示意图](./09-alternate-function-uart-io.png)

### 二、GPIO 的最大输出速度

#### IO 的最大输出速度

向 IO 交替写 `0` 和 `1` 且输出不失真的最快速度，也就是引脚从低电平（0V）切换到高电平（3.3V），再切回低电平的最高反应速度。

下图展示的是推挽输出的引脚不断输出 `1` 和 `0` 的波形；当频率达到某一阈值导致波形无法正常产生时，这个速度就是 IO 的最大输出速度。

![推挽输出波形与最大输出速度示意图](./10-gpio-max-output-speed.png)

#### 上升时间、保持时间、下降时间

理想情况下，向 IO 引脚写 `1` 时，它会瞬间跳变为高电平 3.3V，写 `0` 又会瞬间变回 0V（如左图所示）。

但在实际情况中，电压的上升和下降都需要一定时间，分别称为**上升时间**和**下降时间**；中间稳定保持在 3.3V 的时间称为**保持时间**。

![理想波形与实际波形的上升时间、保持时间、下降时间](./11-rise-hold-fall-time.png)

#### 上升和下降时间对最大输出速度的影响

如下图所示，随着写 `0` 和写 `1` 的频率逐渐提高，保持时间（有效时间）的占比会越来越短，输出有效电压的时长也随之缩短。当速度过快时，就无法输出有效电压了（第三幅波形图），此时说明翻转速度已经超过了 IO 引脚的最大输出速度。

![输出频率提高导致波形失真示意图](./12-speed-limit-distortion.png)

若要提高 IO 引脚的最大输出速度，可以减小上升时间和下降时间，在波形图中体现为增大上升沿和下降沿的陡度，如下图所示：

![减小上升和下降时间以提高最大输出速度](./13-steeper-edges-higher-speed.png)

#### 最大输出速度的选择

STM32F1 的 GPIO 最大输出速度分为三档：**低速（2 MHz）**、**中速（10 MHz）**、**高速（50 MHz）**，可根据 $f = \frac{1}{T}$ 计算得出。

![GPIO 最大输出速度档位与周期频率关系](./14-gpio-speed-options.png)

> [!TIP]
> 选取速度档位时，应选择**满足需求的最小值**。速度设置过高不仅会增加功耗，还可能引入 EMI（电磁干扰）问题。

### 三、实验：LED 闪灯实验

下图是一个简单的点亮发光二极管的电路图，不难得出以下参数：

- $V_{DD} = 3.3\text{V}$
- $V_{\text{LED}} = 0.7\text{V}$
- $V_R = 2.6\text{V}$
- $R = 510\Omega$
- $I = \frac{V_R}{R} \approx 5\text{mA}$

![LED 基础限流点亮电路图](./15-led-basic-circuit.png)

#### 改法 1：推挽接法

如果要控制 LED 熄灭，可以在 `VDD` 端加一个双向开关，改成下图形式：开关向上接通时 LED 亮，向下接通时 LED 灭。

![在 VDD 端增加双向开关控制 LED](./16-led-switch-vdd.png)

这个电路改得有些眼熟——这不就是刚刚学的**推挽**吗？如下图所示，写 `1` 时输出高电平，LED 点亮；写 `0` 时输出低电平，LED 熄灭。有点意思。

![使用推挽输出控制 LED 亮灭](./17-led-push-pull-drive.png)

#### 改法 2：开漏接法

也可以在 `VSS` 端加一个单向开关，改成下图形式：开关闭合时 LED 亮，开关断开时 LED 灭。

![在 VSS 端增加单向开关控制 LED](./18-led-switch-vss.png)

这种改法和上一种不同：上一种类似「双向开关」，这一种是「单向开关」。把双向开关去掉一半，不就变成了单向吗？所以这就是**开漏**！如下图所示，P-MOS 一直断开，写 `0` 时 N-MOS 闭合，LED 点亮；写 `1` 时 N-MOS 断开，引脚呈高阻抗，LED 熄灭。

![使用开漏输出控制 LED 亮灭](./19-led-open-drain-drive.png)

#### STM32 上的 LED 灯接法

那么 STM32 核心板上 `PC13` 引脚的 LED 灯是什么接法呢？

![STM32F103C8T6 核心板实物与 PC13 LED 位置](./20-stm32-board-pc13-led.jpg)

查阅 STM32F103C8T6 核心板原理图，可以看到如下电路。关于这里，我和铁头山羊老师有一点不同看法：铁头山羊老师说「这是标准的开漏接法」，但我觉得推挽和开漏两种接法应该都可以。

![STM32F103C8T6 核心板 PC13 LED 原理图](./21-pc13-led-schematic.png)

#### 代码实现

##### 1. 开启 GPIOC 时钟

首先，要为 `GPIOC` 开启时钟。由于 LED 所在的 `PC13` 引脚属于 `GPIOC`，因此下面代码中的 `GPIOx` 应写为 `GPIOC`：

```c
// 开启 GPIOx 的时钟
RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOx, ENABLE);
```

##### 2. GPIO 模块常用编程接口

| 序号 | 编程接口 | 作用 |
| :---: | --- | --- |
| 1 | `GPIO_Init` | 初始化 IO 引脚 |
| 2 | `GPIO_WriteBit` | 向输出数据寄存器写 1 个比特位 |
| 3 | `GPIO_ReadInputDataBit` | 从输入数据寄存器读 1 个比特位 |
| 4 | `GPIO_ReadOutputDataBit` | 从输出数据寄存器读 1 个比特位 |

`GPIO_Init` 用于配置引脚编号（如 `GPIO_Pin_0`）、工作模式（8 选 1）以及最大输出速度（2 / 10 / 50 MHz 三选一）：

```c
GPIO_Pin   = GPIO_Pin_0 ... GPIO_Pin_15;
GPIO_Speed = GPIO_Speed_2MHz / GPIO_Speed_10MHz / GPIO_Speed_50MHz;

// 输出模式（4 种）
GPIO_Mode = GPIO_Mode_Out_PP;      // 通用输出推挽
            GPIO_Mode_Out_OD;      // 通用输出开漏
            GPIO_Mode_AF_PP;       // 复用输出推挽
            GPIO_Mode_AF_OD;       // 复用输出开漏

// 输入模式（4 种）
GPIO_Mode = GPIO_Mode_IPU;         // 输入上拉
            GPIO_Mode_IPD;         // 输入下拉
            GPIO_Mode_IN_FLOATING; // 输入浮空
            GPIO_Mode_AIN;         // 模拟模式
```

本次实验中：`PC13` 用于输出，由 CPU（代码）控制，属于「通用」；LED 采用开漏接法，且闪灯频率较低，选 `2MHz` 即可。因此初始化代码如下：

```c
// 初始化 PC13 引脚，将 PC13 设置为通用输出开漏模式，2MHz
GPIO_InitTypeDef GPIO_InitStruct = {0};

GPIO_InitStruct.GPIO_Pin = GPIO_Pin_13;        // PC13 引脚
GPIO_InitStruct.GPIO_Mode = GPIO_Mode_Out_OD;  // 通用输出开漏
GPIO_InitStruct.GPIO_Speed = GPIO_Speed_2MHz;  // 最大输出速度 2MHz
GPIO_Init(GPIOC, &GPIO_InitStruct);
```

`GPIO_WriteBit` 用于向 IO 引脚写入电平值（`0` 或 `1`），语法为 `GPIO_WriteBit(端口号, 引脚编号, Bit_RESET / Bit_SET)`。在本次实验中：

```c
GPIO_WriteBit(GPIOC, GPIO_Pin_13, Bit_RESET); // 写 0，亮
GPIO_WriteBit(GPIOC, GPIO_Pin_13, Bit_SET);   // 写 1，灭
```

##### 3. 完整代码（通用输出开漏）

```c
#include "stm32f10x.h"
#include "delay.h"

int main(void)
{
	// 1. 开启 GPIOC 的时钟
	RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOC, ENABLE);

	// 2. 初始化 IO 引脚，将 PC13 设置为通用输出开漏模式，2MHz
	GPIO_InitTypeDef GPIO_InitStruct = {0};

	GPIO_InitStruct.GPIO_Pin = GPIO_Pin_13;        // PC13 引脚
	GPIO_InitStruct.GPIO_Mode = GPIO_Mode_Out_OD;  // 通用输出开漏
	GPIO_InitStruct.GPIO_Speed = GPIO_Speed_2MHz;  // 最大输出速度 2MHz
	GPIO_Init(GPIOC, &GPIO_InitStruct);

	while (1)
	{
		GPIO_WriteBit(GPIOC, GPIO_Pin_13, Bit_RESET); // 写 0，亮
		Delay(100);                                   // 延时 100ms
		GPIO_WriteBit(GPIOC, GPIO_Pin_13, Bit_SET);   // 写 1，灭
		Delay(100);                                   // 延时 100ms
	}
}
```

按 `Ctrl + S` 保存，`F7` 编译，`F8` 下载。按下 STM32 板子上的复位按钮，若 LED 灯闪烁，则说明实验成功。

##### 4. 完整代码（通用输出推挽）

针对 STM32F103C8T6 核心板原理图中 LED 接法的讨论，若改为**通用输出推挽**模式，同样可以完成本次实验：

```c
#include "stm32f10x.h"
#include "delay.h"

int main(void)
{
	// 1. 开启 GPIOC 的时钟
	RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOC, ENABLE);

	// 2. 初始化 IO 引脚，将 PC13 设置为通用输出推挽模式，2MHz
	GPIO_InitTypeDef GPIO_InitStruct = {0};

	GPIO_InitStruct.GPIO_Pin = GPIO_Pin_13;        // PC13 引脚
	GPIO_InitStruct.GPIO_Mode = GPIO_Mode_Out_PP;  // 通用输出推挽
	GPIO_InitStruct.GPIO_Speed = GPIO_Speed_2MHz;  // 最大输出速度 2MHz
	GPIO_Init(GPIOC, &GPIO_InitStruct);

	while (1)
	{
		GPIO_WriteBit(GPIOC, GPIO_Pin_13, Bit_SET);   // 写 1，亮
		Delay(100);                                   // 延时 100ms
		GPIO_WriteBit(GPIOC, GPIO_Pin_13, Bit_RESET); // 写 0，灭
		Delay(100);                                   // 延时 100ms
	}
}
```
