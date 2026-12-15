---
title: "[wazuh] OPNsense서 발생한 이벤트 Wazuh 대시보드에서 확인하기"
date: 2026-12-09 19:03:08 +0900
category: Project
subcategory: SOTI 보안 인프라 구축
tags: []
---

## 1. 목적

OPNsense 웹 GUI 로그인을 일부러 여러 번 실패시켜, **로그인 실패와 그로 인한 IP 차단이 Wazuh에서 탐지되는지** 확인하려 했다.

## 2. 환경

| 장비 | 주소 | 역할 |
| --- | --- | --- |
| Wazuh 서버 | 10.10.10.10 | Wazuh 4.14.11 all-in-one |
| OPNsense | 192.168.0.6 (웹 GUI) | 방화벽, Wazuh 에이전트 설치 |
| 관리 PC | 192.168.0.2 | OPNsense·Wazuh 대시보드 접속 |

OPNsense Wazuh 에이전트 설정(Services → Wazuh Agent → Settings)의 **Applications**에서 Wazuh로 보낼 로그를 고른다. 고른 로그는 `/var/ossec/logs/opnsense_syslog.log`에 복사되고, 에이전트가 이 파일을 읽어 서버로 보낸다.

## 3. 테스트와 결과

| 예상 | 실제 |
| --- | --- |
| 로그인 실패 경보가 뜬다 | 로그인 실패 경보는 뜨지 않았다 |
| 차단 경보의 목적지가 OPNsense(192.168.0.6)다 | 규칙 87702 경보가 떴는데 목적지가 **Wazuh 서버(10.10.10.10:443)**였다 |

## 4. 트러블슈팅 1: 로그인 실패 경보가 뜨지 않음

**원인 1: 로그인 기록을 보내지 않고 있었다**
로그인 실패는 `audit` 로그에 남는데, Applications에 audit를 넣지 않아 Wazuh로 전송되지 않았다. audit를 추가하고 Apply했다.

**원인 2: 로그는 갔지만 레벨 0 규칙에 걸려 버려졌다**
audit를 추가해도 경보가 없었다. OPNsense에서 전송 파일을 확인하니 로그는 있었다.

```sh
grep -i auth /var/ossec/logs/opnsense_syslog.log | tail
```
```text
Dec  9 20:26:04 OPNsense.internal audit[32820]: /index.php: Web GUI authentication error for 'root' from 192.168.0.2
```

이 줄을 Wazuh 서버의 `wazuh-logtest`에 넣어 보니, 프로그램 이름이 `audit`이라서 Wazuh가 Solaris의 보안 감사 로그(BSM)로 오인했다. `solaris_bsm` 디코더가 적용되고 규칙 **6100**("Solaris BSM Auditing messages grouped.", 레벨 0)에 걸렸다. 레벨 0은 경보를 만들지 않는다. 규칙은 한 흐름에 들어가면 그 하위 규칙만 확인하기 때문에, 상위 규칙 없이 만든 커스텀 규칙까지 내려오지 못했다.

**해결: 6100의 하위 규칙 추가**
Wazuh 서버의 `/var/ossec/etc/rules/local_rules.xml`에 추가했다.

```xml
<group name="opnsense,">
  <rule id="100100" level="5">
    <if_sid>6100</if_sid>
    <match>Web GUI authentication error</match>
    <description>OPNsense WebGUI login failed</description>
    <group>authentication_failed,</group>
  </rule>
</group>
```

- `if_sid 6100`: 6100에 걸린 로그 중에서만 확인한다.
- `match`: 로그인 실패 문구가 있으면 레벨 5 경보를 만든다.
- `authentication_failed` 그룹: 대시보드의 Authentication failure 집계에 포함된다.

```bash
sudo systemctl restart wazuh-manager
```

재시작 후 로그인을 실패시키자 경보가 정상으로 떴다.

## 5. 트러블슈팅 2: 목적지가 Wazuh 서버로 찍힌 경보

로그인을 6번 이상 실패하자 OPNsense GUI에 접속할 수 없게 됐고, 같은 PC에 열어 둔 Wazuh 대시보드도 몇 초 멈췄다가 다시 로드됐다. 그 뒤 Wazuh에 다음 경보가 있었다.

| 시각 | 규칙 | 출발지 | 목적지 |
| --- | --- | --- | --- |
| 19:26:26 | 87702 | 192.168.0.2 | 10.10.10.10:443 |

**원인 분석**
1. OPNsense는 로그인 실패가 쌓인 IP를 `sshlockout` 테이블에 넣는다. 이 테이블은 OPNsense 자신(웹 GUI·SSH)으로 가는 접속만 막는다.
2. 이때 잠금 스크립트(`lockout_handler`)가 `pfctl -k <IP>`로 **그 IP의 모든 연결 상태를 끊는다.** 관리 PC와 Wazuh 대시보드 사이의 연결도 여기에 포함된다.
3. 브라우저는 연결이 끊긴 줄 모르고 기존 연결로 패킷을 보냈고, 응답이 없자 **RA(Reset+Ack) 패킷**으로 연결을 강제 종료했다.
4. 방화벽은 상태 기록이 없는 이 패킷들을 **Default deny / state violation rule**로 막고 `filterlog`에 기록했다.
5. Applications에 filterlog가 들어 있어 이 기록이 Wazuh로 전송됐고, 같은 출발지의 반복 차단을 규칙 87702가 탐지했다.
6. 브라우저가 새 연결(SYN)을 열자, Wazuh 서버로 가는 연결은 sshlockout 대상이 아니라 정상으로 통과했다.

OPNsense 필터 로그에서 실제 차단 줄을 확인했다.

| 항목 | 값 |
| --- | --- |
| 출발지 → 목적지 | 192.168.0.2:51555 → 10.10.10.10:443 |
| TCP 플래그 | RA |
| 걸린 규칙 | Default deny / state violation rule |

## 6. 규칙 87702 해석

```xml
<rule id="87702" level="10" frequency="18" timeframe="45" ignore="240">
  <if_matched_sid>87701</if_matched_sid>
  <same_source_ip />
  <description>Multiple pfSense firewall blocks events from same source.</description>
```

**같은 출발지 IP가 45초 안에 18번 이상 방화벽에 차단되면** 레벨 10 경보를 내고, 그 뒤 **240초(4분)** 동안은 같은 경보를 다시 내지 않는다. 경보에는 묶인 차단 기록 중 마지막 것의 목적지가 표시된다. 그래서 백그라운드로 요청을 많이 보낸 Wazuh 대시보드 탭의 목적지(10.10.10.10)가 찍혔다. 잠긴 동안 OPNsense GUI 새로고침도 필터 로그에는 남지만, 4분 쉬는 시간 안이거나 45초에 18번을 채우지 못하면 경보가 뜨지 않는다.

## 7. 알게 된 점

- 에이전트는 **보낼 로그를 고르기만** 하고, 판단은 서버의 디코더와 규칙이 한다.
- 로그가 서버에 도착해도 **레벨 0 규칙에 걸리면 화면에 보이지 않는다.** `wazuh-logtest`로 어느 디코더·규칙에 걸리는지 먼저 확인한다.
- sshlockout은 OPNsense 자신으로 가는 접속만 막지만, 잠그는 순간 **그 IP의 기존 연결을 전부 끊는다.**
- 87702는 "공격"이 아니라 "같은 IP의 반복 차단" 패턴을 잡는다.

