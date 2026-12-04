# ovice 앱에서 가져온 3D

이 폴더는 ovice 앱(`/Users/mer/Develop/oh-my-vibecode/ovice`, 커밋 `b8bc176`, 2026-12-03)의 `src/` 일부를 **폴더 모양 그대로** 복사한 것이다.
직원층(`scene/floors/staff.ts`) · 층 그리기(`scene/building/`) · 캐릭터와 움직임(`character/`) · 조명(`scene/Lighting.tsx`)과, 그것들이 불러 쓰는 파일만 들어 있다.
캐릭터 모델은 `public/models/ovice_guy.glb`.

- 여기 파일은 되도록 고치지 않는다. 랜딩에서 필요한 것은 바깥(`src/scene/` 등)에서 감싸서 쓴다.
- 앱이 바뀌어 다시 가져올 때는 같은 파일 목록을 앱에서 다시 복사한다.
- 다음 장면(건물 밖, 건물 네 채, 도시)을 만들 때 `scene/city/` 등이 더 들어온다.
