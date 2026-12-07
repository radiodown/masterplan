# 포레스트 플랜

아이파크 포레스트 84B의 납부 일정과 보유자산을 기준으로 입주 자금을 계산하는 로컬 웹 앱입니다. 프런트엔드는 React와 Vite, 백엔드는 Node.js와 Express로 작성했습니다.

개요 게이지에서 납부 완료 금액, 보유자산, 월저축 반영액, 중도금 상환액과 추가 필요 금액을 볼 수 있습니다. 중도금 상환 슬라이더는 1차부터 원금을 순서대로 배정합니다. 상환액은 별도로 마련하는 자금으로 계산됩니다.

## 실행

Node.js 22 이상에서 다음 명령을 실행하고 [로컬 웹 앱](http://127.0.0.1:5174)을 엽니다.

```powershell
npm ci
npm run dev
```

`npm test`로 계산을 검증할 수 있습니다. `npm run build` 후 `npm start`를 실행하면 빌드된 웹 앱이 [127.0.0.1:4174](http://127.0.0.1:4174)에서 제공됩니다. 변경 사항은 이 컴퓨터의 `.data/plan.json`에 저장됩니다.

## 집값 분석기

**집값 분석기 → 지금 갱신**을 누르면 공개 실거래와 호가를 가져와 한국 시간 기준으로 `.data/market.json`에 일별 기록을 저장합니다. 같은 날 다시 갱신하면 그날 기록을 갱신합니다. 실거래는 11개 주택형별로 조회할 수 있습니다. 84A·84B·84C의 매물 수와 호가 중간값은 부톡의 공개 게시물을 전용면적으로 구분해 집계합니다. 분양가 대비 등락률은 거래와 같은 주택형·층 구간의 최초 모집공고 공급금액을 기준으로 계산합니다.

## 호재 분석기

**호재 분석기**에서 2026년 8월 1일 이후의 3호선 파주 연장, 조선대병원 파주 유치, GTX-A 삼성역 개통 관련 소식을 확인할 수 있습니다. 타임라인에는 84B 분양권의 계약일 기준 월별 실거래 중간값과 거래 건수가 한 달에 한 번씩 표시됩니다. 해제된 계약은 집계에서 제외합니다. **최신 기사 가져오기**는 Google 뉴스의 관련 기사 제목과 원문 링크를 조회합니다. 검토한 타임라인 항목은 `src/developmentTimeline.js`에서 관리합니다.

## 84B 내 집 편집기

기존 앱의 **3D 평면 → 내 집 편집기**에서 별도 탭을 열거나 [개발용 편집기](http://127.0.0.1:5174/studio/)에 바로 접속합니다. 빌드한 앱에서도 같은 `/studio/` 경로를 사용합니다.

- 3D 평면에서 공간을 선택하면 84B 마감표의 벽·바닥 제품과 견본을 볼 수 있습니다. **기본형 1인칭 보기**로 해당 공간에 들어갈 수 있고, 거실·주방·안방·부부욕실에서는 고해상도 렌더 원본도 열 수 있습니다.
- 1인칭 보기와 Blender 렌더는 창빛과 기본 천장등 색상을 공유합니다. 주방에서는 천장 매입등 세 개가 상판과 식당 쪽을 비춥니다. [주방 조명 전후 비교](docs/previews/84b-kitchen-lighting.jpg) · [고해상도 렌더 스크립트](scripts/render_84b_stills.py)
- 평면에서 가구를 끌어 놓고 상세 패널에서 이름, 크기, 중심 좌표와 회전각을 지정합니다. 입력값은 Enter를 누르거나 입력칸을 벗어나면 적용됩니다.
- **이케아 예테보(JÄTTEBO) 2.5인용**은 **가구 목록 → 소파·침대**에서 추가합니다. 정면을 기준으로 왼쪽에 긴 의자와 팔걸이가 있고, 오른쪽 좌석은 옆이 열려 있습니다. 전체 크기는 가로 190 × 최대 깊이 160 × 높이 71 cm입니다. 기본 커버는 삼살라 그레이베이지입니다. 목록과 배치 상세에서 코듀로이·부클레·셔닐 커버 9종을 고를 수 있습니다. [그레이베이지 렌더](docs/previews/84b-ikea-jattebo-grey-beige.jpg) · [커버별 비교](docs/previews/84b-ikea-jattebo.jpg) · [3D 모델](public/models/IKEA-JATTEBO-2.5-seat-Left-Chaise.glb) · [이케아 공식 치수](https://www.ikea.com/kr/ko/p/jaettebo-2-5-seat-mod-sofa-w-chaise-longue-left-samsala-grey-beige-s39471339/)
- **이케아 에케네세트(EKENÄSET) 암체어**는 **가구 목록 → 의자**에서 추가합니다. 참나무무늬 프레임에 실란다 라이트베이지 커버를 씌운 모델로, 가로 65 × 깊이 74 × 높이 75 cm이며 좌판 높이는 44 cm입니다. [스튜디오 이미지](docs/previews/84b-ikea-ekenaset.png) · [편집기 모델 렌더](docs/previews/84b-ikea-ekenaset-model.jpg) · [3D 모델](public/models/IKEA-EKENASET-106.243.33.glb) · [이케아 제품 정보](https://www.ikea.com/kr/ko/p/ekenaeset-armchair-oak-effect-kilanda-light-beige-10624333/)
- **세레스홈 에셀 오크 스툴의자**는 **의자**에서, **베네 오크 슬림테이블 1400**은 **테이블·책상**에서 추가합니다. 스툴은 지름 30 × 높이 43 cm, 테이블은 가로 140 × 깊이 34 × 높이 73 cm입니다. 두 제품은 오크색이며 스툴을 테이블 다리 사이로 밀어 넣을 수 있습니다. [오크색 렌더](docs/previews/84b-cereshome-bene-1400-esel-oak.png) · [스툴 GLB](public/models/CERESHOME-Esel-Oak-Stool.glb) · [테이블 GLB](public/models/CERESHOME-Bene-Oak-Slim-Table-1400.glb)
- **소프트 원형 러그**는 **가구 목록 → 소품**에서 추가합니다. 기본은 밀크 화이트로, 지름 160 cm에 두께 2.8 cm입니다. 실 끝을 자른 긴 파일과 가장자리의 부드러운 털결을 모델링했습니다. 월넛 가구 곁에는 오트밀 베이지를 추천합니다. 웜 그레이지와 세이지 그린도 고를 수 있고, 배치 후에는 러그마다 색상과 지름을 바꿀 수 있습니다. [질감과 네 색상 비교](docs/previews/84b-soft-round-rug.jpg) · [네 색상이 포함된 GLB](public/models/Soft-Round-Pile-Rug.glb)
- **모네 〈건초더미, 눈 내린 아침〉(W1276)**은 기본 배치의 거실 소파 위 아트월에 걸려 있습니다. 게티 미술관의 1891년작 공개 이미지를 월넛 프레임에 담았습니다. 프레임은 가로 125 × 세로 82.5 × 두께 5 cm이며 그림 중심은 바닥에서 145 cm입니다. 다른 배치안에서는 **가구 목록 → 소품**에서 선택해 같은 벽에 걸고, 배치 상세에서 크기와 설치 높이를 조정할 수 있습니다. [거실 미리보기](docs/previews/84b-monet-w1276-art-wall.jpg) · [액자 확대](docs/previews/84b-monet-w1276-frame.jpg) · [액자 GLB](public/models/Monet-W1276-Wheatstacks.glb) · [게티 미술관 원작](https://www.getty.edu/art/collection/object/103RK8)
- 제품 목록에서 IKEA 가구, 아르떼미데 조명, 삼성전자 가전을 제조사 외형 치수로 추가할 수 있습니다. 배치 상세의 **제품 바꾸기**로 같은 종류의 모델을 비교하고 제품 번호와 공식 정보 링크를 볼 수 있습니다.
- **삼성 가전**의 3D·1인칭 보기에서 키친핏의 가로 손잡이 홈, 원바디의 유리 도어 안쪽 드럼, AI 스팀의 도킹 입구와 라이다 센서를 살펴볼 수 있습니다. [삼성 가전 3종 렌더 미리보기](docs/previews/84b-samsung-appliances.jpg)
- 84B 주방 조리대에는 선택 옵션인 검정색 LG 인덕션이 설치됩니다. 삼성 비스포크 AI 식기세척기 14인용(DW90F79P1USWS, 새틴 화이트)은 싱크볼 왼쪽 하부장에 기본 배치됩니다. 편집기에서 옮긴 뒤에는 **설치 자리에 놓기**로 되돌릴 수 있습니다. [주방 렌더](public/renders/84B-kitchen.png)
- **아르떼미데 조명**에서 네시노·톨로메오 탁상등과 카스토레 25 펜던트를 배치합니다. 탁상등을 놓을 때는 현재 공간에서 선택한 가구의 상판을 먼저 사용합니다. 상판을 옮기거나 돌리면 그 위의 조명도 따라갑니다. 배치 상세에서 전원을 전환하고 펜던트가 천장에서 내려오는 길이를 조정할 수 있습니다. [가구·조명 10종 미리보기](docs/previews/84b-furniture-lighting.jpg)
- **렉슨 미나 L**은 **가구 목록 → 조명**에서 추가합니다. 갓 지름은 140 mm, 높이는 170 mm, 받침 지름은 88 mm입니다. 실버 알루미늄 받침 뒷면에 USB-C 포트가 있고, 배치 상세에서 유백색 갓의 따뜻한 백색광을 켜고 끌 수 있습니다. [점등·소등 미리보기](docs/previews/84b-lexon-mina-l.jpg) · [GLB 모델](public/models/Lexon-Mina-L.glb) · [렉슨 제품 정보](https://lexon-design.com/kr/mina-l)
- **톨로메오 데스크 램프**는 **마이크로 · 미디 · 미니 · 스탠다드** 중에서 고릅니다. 기본은 마이크로입니다. **가구 추가 → 조명**에서 크기를 고르거나 놓아 둔 램프의 **배치 상세 → 사이즈**를 바꿀 수 있습니다. 받침 중심과 조명 전원을 유지하며, 기본 자세의 높이는 각각 370, 500, 540, 645 mm입니다. GLB의 `Micro`, `Midi`, `Mini`, `Standard` 애니메이션으로도 같은 크기를 선택할 수 있습니다. [크기 비교 렌더](docs/previews/84b-artemide-tolomeo.jpg) · [GLB 파일](public/models/Artemide-Tolomeo.glb) · [Artemide 제품 정보](https://www.artemide.com/en/subfamily/1849546/tolomeo-table)
- **티지오 데스크 램프**는 **가구 추가 → 조명**의 한 항목에서 **미니(Micro) · 35 · 클래식 · 클래식 LED**를 고릅니다. 기본 배치에는 클래식 LED(A009210)가 들어 있습니다. 배치 상세의 사이즈 선택은 받침 중심을 유지하며, 클래식과 클래식 LED의 기본 자세 높이는 660 mm입니다. GLB에서는 `Micro`, `35`, `Classic` 애니메이션으로 세 가지 크기를 선택합니다. [렌더 이미지](docs/previews/84b-artemide-tizio.jpg) · [GLB 파일](public/models/Artemide-Tizio.glb) · [Artemide 제품 정보](https://www.artemide.com/en/product/modalProdotto?id=572435)
- IKEA **이샥트 플로어스탠드·독서등**(904.597.15)은 높이 1,800 mm, 폭 500 mm, 받침 지름 240 mm의 바닥 조명입니다. 배치 상세에서 전원을 켜면 큰 원반은 천장을, 작은 원반은 독서 자리를 비춥니다. [모델 미리보기](docs/previews/84b-isjakt.jpg) · [GLB 파일](public/models/IKEA-ISJAKT-904.597.15.glb) · [이케아 제품 정보](https://www.ikea.com/kr/ko/p/isjakt-led-floor-uplighter-reading-lamp-dimmable-nickel-plated-90459715/)
- **와피데일 덴톤 85 월넛**은 한 통씩 선반이나 상판에 놓고 복제할 수 있습니다. 가로 240 × 깊이 287 × 높이 340 mm이며 깊이에 후면 단자 12 mm가 포함됩니다. 배치 상세의 **전면 그릴**에서 장착·분리를 선택할 수 있습니다. [모델 미리보기](docs/previews/84b-denton-85-walnut.jpg) · [GLB 파일](public/models/Wharfedale-Denton-85-Walnut.glb) · [Wharfedale 제품 정보](https://www.wharfedale.co.uk/products/denton-85?variant=49337350586716)
- **와피데일 린톤 85 월넛**은 가구 목록의 **가전**에서 전용 받침대를 장착한 한 통씩 추가합니다. 가로 300 × 깊이 360 × 높이 1,002 mm입니다. **배치 상세 → 전용 받침대 → 분리**를 선택하면 높이 565 mm의 본체를 선반이나 상판에 올릴 수 있습니다. **전면 그릴**도 따로 분리해 세 유닛을 볼 수 있습니다. [모델 미리보기](docs/previews/84b-linton-85-walnut.jpg) · [GLB 파일](public/models/Wharfedale-Linton-85-Walnut.glb) · [스피커 사양](https://www.wharfedale.co.uk/products/linton?variant=49337422381404) · [받침대 사양](https://www.wharfedale.audio/produkte/stands/linton-stand)
- **LEAK Stereo 130 월넛**은 **가구 추가 → 가전**에서 선택해 선반이나 거실장 위에 놓을 수 있습니다. 가로 326 × 깊이 276 × 높이 146 mm이며 전면 다이얼, 상판 통풍구, 후면 입력·출력 단자를 재현했습니다. [모델 미리보기](docs/previews/84b-leak-stereo-130-walnut.jpg) · [GLB 파일](public/models/LEAK-Stereo-130-Walnut.glb) · [LEAK 제품 사양](https://leak-hifi.co.uk/products/stereo-130?variant=49669761335560)
- IKEA **홀메루드 보조테이블**(005.414.23)은 참나무무늬의 양면 오픈 선반입니다. 가로 805 × 깊이 305 × 높이 520 mm이며 긴 수납칸의 안쪽 너비는 530 mm입니다. 거실의 미나 조명 아래에는 아트북과 청자색 그릇이, 아글라오네마 아래에는 남색 책과 나무 보관함, 작은 화병이 놓여 있습니다. [거실 선반 소품 미리보기](docs/previews/84b-holmerud-shelves.jpg) · [모델 미리보기](docs/previews/84b-holmerud.jpg) · [GLB 파일](public/models/IKEA-HOLMERUD-005.414.23.glb) · [이케아 치수 도면](https://www.ikea.com/kr/ko/images/products/holmerud-side-table-oak-effect__1213554_pe911172_s5.jpg)
- IKEA **스톡홀름 2025 커피테이블**(005.865.53)은 **가구 목록 → 테이블·책상**에서 추가합니다. 지름 970 mm, 높이 380 mm이며 테두리보다 10 mm 낮은 강화유리 상판 아래로 참나무무늬목 십자 받침이 보입니다. [단독 제품 렌더](docs/previews/84b-ikea-stockholm-2025-coffee-table.jpg) · [GLB 파일](public/models/IKEA-STOCKHOLM-2025-005.865.53.glb) · [이케아 제품 정보](https://www.ikea.com/kr/ko/p/stockholm-2025-coffee-table-oak-veneer-glass-00586553/)
- 주방 냉장고장에는 삼성 비스포크 키친핏 1도어 냉장·냉동·김치 세트가 들어갑니다. 세 대 사이에 10 mm씩 둔 외형은 가로 1,805 × 깊이 688 × 높이 1,853 mm입니다. **배치 상세 → 도어 패널 색상**에서 각 도어의 색을 바꾸고, **제품 크게 보기**에서 회전·확대하거나 선택한 색으로 GLB를 저장할 수 있습니다. [단독 제품 보기](http://127.0.0.1:5174/studio/?product=bespoke-1door-trio) · [기본 색상 GLB](public/models/Samsung-Bespoke-1Door-Trio.glb) · [삼성 설치 가이드](https://www.samsung.com/sec/kimchi-refrigerators/)
- 3D로 전체 배치를 둘러보고 1인칭으로 공간에 들어갑니다. 1인칭 화면을 눌러 WASD 또는 방향키로 이동하고 드래그로 시선을 돌릴 수 있습니다. 공간 목록에서 출발점을 바꾸고 눈높이와 시야각을 조정합니다.
- 첫 실행 시 예시 가구가 표시됩니다. 3D와 1인칭 보기에서 소파의 직조감과 봉제선, 침구의 접힘, 수납장 내부를 살펴볼 수 있습니다. 가구의 크기를 바꾸면 모델도 입력한 치수에 맞춰 조정되며, 편집한 배치는 현재 브라우저에 자동 저장됩니다.
- 주방 조리대 끝에는 스테나레드 식탁(1,400 × 750 × 740 mm)의 짧은 변이 맞닿습니다. 밝은 석영 상판과 대나무 프레임, 조리대와의 약 16 cm 단차를 볼 수 있습니다. [주방 1인칭 보기](http://127.0.0.1:5174/studio/?view=walk&room=kitchen&select=604.678.87) · [배치 미리보기](docs/previews/84b-stenared.jpg) · [식탁 GLB](public/models/IKEA-STENARED-604.678.87.glb)
- 단지 3D와 일조 시뮬레이션은 [2차 계획](COMPLEX-3D-PLAN.md)에 정리했습니다.

## 계산 기준

- 분양가 **6억 2,950만원**에서 분양 계약금 **3,147만원**과 중도금 **3억 7,770만원**을 빼 분양 잔금 **2억 2,033만원**을 계산합니다. 원본 잔금과 1만원 차이가 있습니다.
- 초기 계획에서 기준일보다 앞선 직접 납부 항목을 납부 완료로 표시합니다. 납부 일정에서 상태를 수정할 수 있습니다. 옵션·확장은 일정에 적힌 납부액 기준으로 합산합니다.
- 중도금 이자는 실행일과 상환일 사이의 실제 경과 일수를 365일로 나누어 계산합니다. 각 회차의 금리는 6개월마다 갱신되고 입주일에 이자를 일괄 정산합니다.
- 입주 정산금은 중도금 잔여 원금과 아직 납부하지 않은 잔금·옵션·취득세·이자의 합입니다. 정산금에서 입주 시 가용자금을 차감하면 입주 부족분이 남습니다. 입주 전 현금이 부족한 경우 별도로 표시합니다.
- 대출 상환 탭에서는 지인 차입액을 입주 부족분에 우선 충당합니다. 나머지를 잔금대출 원금의 기본값으로 사용하며, 대출 금액을 직접 지정할 수 있습니다. 잔금대출은 입력한 연 금리와 기간으로 원리금균등 월 납부액을 계산합니다. 초기값은 연 4%, 30년입니다. 지인 차입액은 무이자 60개월 원금균등으로 계산합니다. 잔금대출 월 추가 납부액은 첫 60개월과 이후로 나눠 원금에 적용하고, 예상 단축 기간을 계산합니다.
