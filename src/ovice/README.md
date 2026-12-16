# ovice 앱에서 가져온 3D

이 폴더는 ovice 앱(`/Users/mer/Develop/oh-my-vibecode/ovice`, 커밋 `b8bc176`, 2026-12-03)의 `src/` 일부를 **폴더 모양 그대로** 복사한 것이다.
직원층(`scene/floors/staff.ts`) · 층 그리기(`scene/building/`) · 캐릭터와 움직임(`character/`) · 조명(`scene/Lighting.tsx`)과, 그것들이 불러 쓰는 파일만 들어 있다.
캐릭터 모델은 `public/models/ovice_guy.glb`.

- 여기 파일은 되도록 고치지 않는다. 랜딩에서 필요한 것은 바깥(`src/scene/` 등)에서 감싸서 쓴다.
- 앱이 바뀌어 다시 가져올 때는 같은 파일 목록을 앱에서 다시 복사한다.
- 다음 장면(건물 밖, 건물 네 채, 도시)을 만들 때 `scene/city/` 등이 더 들어온다.

## 2026-12-16 부분 갈아끼우기

소유자 요청으로 새 Claude 건물(돔 지붕 홀), 새 발전소, 새 엘리베이터만 앱(커밋 `54afa64`)에서 다시 가져왔다:
`scene/city/buildings/{ClaudeBuilding,PowerPlant,low}`, `scene/city/bake`, `scene/building/{Lift,Floor,StaticMerge,Shell}`,
`scene/{geometry,demand}`, `scene/retro/{palette,materials}`. 옛 `scene/building/Elevator.tsx`는 앱에서 `Lift.tsx`로 합쳐져 지웠다.
나머지 파일은 아직 예전(`b8bc176`) 그대로다. `character/outfits.ts`에는 랜딩 주인공용 `silver`를 더했다.

## 2026-12-16 도구 회사 안 장면용으로 더 가져옴

'도구 회사 안' 장면이 앱의 도구 회사 층 만들기(`scene/floors/kit.ts`)를 쓰려고, 그것과 층 그리기(`scene/building/FloorScene.tsx`)가
기대는 파일을 앱(`54afa64`)에서 함께 가져왔다: `building/offices/{index,layout}`, `i18n`, `scene/building/{plan,measures,RetroItems}`,
`scene/layout`, `scene/meeting/layout`, `scene/retro/office/*`(가구), `character/clips/*`, `theme/tokens`, `store/settings`.
