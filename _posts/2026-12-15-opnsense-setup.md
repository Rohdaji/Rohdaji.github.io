---
title: "[OPNsense] 초기 설치가이드"
date: 2026-12-15 12:29:47 +0900
category: Project
subcategory: SOTI 보안 인프라 구축
tags: []
---
### > 본 글의 캡처는 VM에서 찍었지만, 설명은 실제 장비에 USB로 부팅하는 기준이다. 설치 화면은 동일하고, NIC·디스크 이름만 실제 장비와 다르게 보인다.

## 1. OPNsense 설치 USB

- 8GB 이상 USB
- Rufus 또는 balenaEtcher

---

## 2. 이미지 다운로드 
- https://opnsense.org/download/ 에 접속
- 아래와 같이 선택한다.

| 항목 | 선택 |
|---|---|
| Architecture | amd64 |
| Image type | **vga** |
| Mirror | 가까운 미러 (한국 또는 일본) |

- `OPNsense-26.7-vga-amd64.img.bz2` 파일 다운로드 됨
- `.bz2` 파일을 7-Zip으로 풀어 `.img` 파일로 만든다.

---

## 3. Rufus로 굽기
- **장치** : 꽂은 USB를 선택
- **부트 선택** : `.img` 파일을 고르기
- **DD 이미지 모드**로 시작

---

## 4. 부팅하기
- 방화벽 PC에 USB 꼽기
- BIOS 모드로 들어가서 부트 우선순위를 USB로 변경해준 후 부팅하기

---

## 5. OPNsense 설치
\[아이디 비밀번호는 `installer/opnsense`\]
- 부팅이 되면 자동으로 LAN 카드에 192.168.1.1/24로 아이피가 붙게 되면서 다음과 같이 나타남
![초기 부팅 화면](/assets/images/posts/2026-12-15-opnsense-setup/image-2.png)

---

-  installer 계정으로 로그인하면 다음과 같이 OPNsense 설치 프로그램 으로 들어간다. 첫 단계는 키보드 배열을 고르는 Keymap Selection 화면이다.
>>> Continue with default keymap 이 선택된 상태에서 Enter
![키보드 관련 설정](/assets/images/posts/2026-12-15-opnsense-setup/image-4.png)

---

- 두 번째 단계는 설치 방식 선택이다. OPNsense 디스크에 어떤 파일 시스템으로 설치할지 고르는 메뉴다
>>> Install (ZFS) 로 설치
![파일 시스템 설정](/assets/images/posts/2026-12-15-opnsense-setup/image-5.png)
>>>

ZFS를 고르는 이유

| 비교 | ZFS | UFS |
|---|---|---|
| 갑작스러운 정전 | **강함.** 쓰기 도중 꺼져도 파일 시스템이 잘 안 깨짐 | 정전 시 파일 시스템 검사와 손상 가능성이 있음 |
| 스냅샷 | 지원 | 미지원 |
| 메모리 사용 | 조금 더 씀 | 적음 |

---

- ZFS 구성 방식(가상 디바이스 종류) 선택 화면으로 디스크를 몇 개, 어떤 방식으로 묶어서 쓸지 정하는 단계 RAID 구성을 고르는것과 같음
>>>Stripe Stripe - No - Redundancy 선택
![디스크 설정](/assets/images/posts/2026-12-15-opnsense-setup/image-6.png)

---

- OPNsense를 설치할 디스크를 고르는 메뉴
>>>**스페이스바로 체크([*])** 한 뒤 OK <br>(실제 장비에서는 SSD 모델명이 보임 디스크가 여러 개면 용량을 보고 하나를 고르면 됨)
![디스크 설정2](/assets/images/posts/2026-12-15-opnsense-setup/image-7.png)

---

- 선택한 디스크의 내용을 전부 지우고, 설치하기 전 마지막 확인 화면
>>>**YES** 한 뒤 OK 하면 설치 진행 됨
![디스크 설정3](/assets/images/posts/2026-12-15-opnsense-setup/image-8.png)
![설지 진행 중](/assets/images/posts/2026-12-15-opnsense-setup/image-9.png)

---

- 설치 완료 후 라이브 모드의 `root` / `opnsense`로 로그인 후, 6번 옵션으로 재부팅하기 이때 **USB 제거**해야 디스크에 복제된 OPNsense로 부팅이 됌
![라이브 모드 -> 디스크 모드](/assets/images/posts/2026-12-15-opnsense-setup/image-10.png)

---

- 재부팅 후 `root` / `opnsense` 로 로그인하고, 콘솔 메뉴 **3) Reset the root password** 로 바로 새 비밀번호로 바꾼다.
![root 비밀번호 초기화](/assets/images/posts/2026-12-15-opnsense-setup/image-11.png)
![root 비밀번호 초기화2](/assets/images/posts/2026-12-15-opnsense-setup/image-12.png)

