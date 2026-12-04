/* 발표회 체험판이 쓰는 Firebase 설정 (나무 길 보드게임과 같은 namu 프로젝트)
   - 데이터는 sel_rooms 칸에만 저장돼서 보드게임 데이터와 섞이지 않아요.
   - 이 값은 공개되어도 괜찮은 '주소' 같은 정보예요. 실제 보안은 Firebase 보안 규칙이 지켜요. */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDu79Xffkp4dNWlQsGg7bh5MXwwFjkbOjE",
  authDomain: "namu-8da71.firebaseapp.com",
  projectId: "namu-8da71",
  storageBucket: "namu-8da71.firebasestorage.app",
  messagingSenderId: "159145471894",
  appId: "1:159145471894:web:9d2e3e4e2d729c20f037b7"
};
