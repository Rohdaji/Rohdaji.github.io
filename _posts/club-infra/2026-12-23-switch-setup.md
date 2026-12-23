---
title: '[Switch] 스위치 설정과 Trunk'
post_slug: switch-setup
date: 2026-12-23 13:53:00 +0900
tags: []
---

## 1. 스위치 VLAN 구성

![스위치 포트 · VLAN 구성]

![](/assets/images/posts/bc34d912-ac1b-423d-bf8c-2be39cd7ff11.png)

| 포트 | 장비 | 모드 | VLAN |

|---|---|---|---|

| 1 | OPNsense (관리) | access | 99 |

| 2 | OPNsense (트렁크) | trunk | 10, 20, 40, 50 |

| 3–4 | 관리용 노트북 | access | 99 |

| 5–6 | Wazuh, Zabbix | access | 10 |

| 7, 9 | 컨트롤러·컴퓨트 NIC1 | trunk | 20, 30 |

| 8, 10 | 컨트롤러·컴퓨트 NIC2 | trunk | 40, 50 |

| 11 | 스토리지 | access | 30 |

| 12–24 | 미사용 | shutdown | 999 |

### access 포트: VLAN 하나만 쓰는 장비

\`\`\`

interface GigabitEthernet0/5

 switchport mode access

 switchport access vlan 10

 spanning-tree portfast

\`\`\`

### trunk 포트: 랜선 하나로 여러 VLAN을 쓰는 장비

```plain
interface GigabitEthernet0/7

 switchport trunk encapsulation dot1q

 switchport trunk allowed vlan 20,30

 switchport mode trunk

```


나머지 포트는 위 표에 맞춰 VLAN 번호만 바꿔 같은 방식으로 설정했다.

\### 스토리지망(VLAN 30)을 방화벽에 연결하지 않은 이유

스토리지 트래픽이 방화벽을 거치면 방화벽의 1Gbps 포트가 병목이 된다.

그래서 컨트롤러와 컴퓨트를 VLAN 30에도 직접 연결해,

방화벽을 거치지 않고 스토리지와 통신하도록 설계했다.

\<details>

\<summary>전체 설정 명령어 보기\</summary>

\`\`\`

(여기에 전체 명령어)

\`\`\`

\</details>

![](/assets/images/posts/bc34d912-ac1b-423d-bf8c-2be39cd7ff11.png)
