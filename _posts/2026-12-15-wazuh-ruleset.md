---
title: "[Wazuh] OPNsense에서 차단된 아이피의 요청 탐지"
date: 2026-12-15 16:18:09 +0900
category: Project
subcategory: SOTI 보안 인프라 구축
tags: []
---


## 이전에 Wazuh server와 OPNsense 에 설치된 Wazuh agent 연동을 마쳤다면, 이제 로그를 찍어볼것이다. 제일 먼저 로그인 관련 로그를 찍고 확인해볼것이다. 
## 본래 의도는 로그인 실패 후 어떤 아이피가 차단되었는지 보고싶었으나, 그 과정에서 차단된 아이피로부터 반복적인 요청이 들어오는것을 탐지한다는것을 확인했다.

---

## 1. Agent가 수집할 application에 audit 추가
- OPNsense의 Audit로그는 "누가 언제 들어왔고, 무엇을 바꿨는지" 를 남기는 곳으로, 웹 GUI 로그인, SSH.콘솔 인증, 권한 상승, 설정 변경, 사용자 인증 관리 같은 사용자의 행동을 로깅하는 파일이다.
![alt text](/assets/images/posts/2026-12-15-wazuh-ruleset/image.png)

---

## 2. OPNsense WEB GUI Login N회 이상 실패하기
- N회 이상 실패하게 되면 OPNsense가 자동 생성하는 **sshlockout** 룰에 의해 헤당 IP가 pf 테이블 `<sshlockout>`에 추가되고, 방화벽의 SSH, HTTPS 접속이 차단된다.

```bash 
#방화벽 쉘에 입력해 차단된 IP를 확인
pfctl -t sshlockout -T show  
#차단 해제 (SSH가 막혔으므로 콘솔에서 실행)
pfctl -t sshlockout -T delete <차단된 IP>
```

---

## 3. Wazuh 대시보드에서 Threat Hunting 확인
- 87702는 OPNsense(pf) 방화벽 차단 로그가 **같은 출발지에서 짧은 시간 안에 여러 번** 발생하면
올라오는 상관 분석(Correlation) 룰이다. 단일 차단은 낮은 레벨로 기록되지만,
반복되면 스캔이나 무차별 접속 시도로 의심해 레벨 10으로 알린다.
![alt text](/assets/images/posts/2026-12-15-wazuh-ruleset/image-1.png)

#### 방화벽 반복 차단 탐지 (Rule 87702)

| 항목 | 값 |
|---|---|
| 룰 | 87702 – Multiple pfSense firewall blocks events from same source |
| 레벨 | 10 |
| 출발지 | 192.168.0.2 |
| 목적지 | 192.168.0.6 (OPNsense WAN) |
| 포트 | 443 (웹 GUI) |

---

## 마무리
- 로그인 실패로 IP가 차단된 뒤에도 브라우저는 웹 GUI에 계속 재접속을 시도한다.
  그 요청이 모두 sshlockout 룰에 막히면서 차단 로그가 짧은 시간에 반복해서 쌓였고,
  Wazuh가 이를 룰 87702(같은 출발지 반복 차단)로 묶어 레벨 10으로 탐지했다.
- 차단은 OPNsense(sshlockout)가 하고, Wazuh는 기록·알림만 한다.
