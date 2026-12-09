// 建立湖畔公園 GitHub Pages 前端的 Three.js 3D 場景與角色控制。
class ParkScene { // 封裝公園中的 Three.js 物件與互動邏輯。
  constructor(container) { // 建立場景、透視攝影機、渲染器與公園物件。
    this.scene = new THREE.Scene(); // 建立 Three.js 場景。
    this.scene.background = new THREE.Color("#86aeb2"); // 設定降低亮度的藍綠色天空背景。
    this.scene.fog = new THREE.Fog("#86aeb2", 110, 190); // 以較遠的柔和霧氣降低場景過曝感。
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 180); // 建立透視攝影機。
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); // 建立啟用抗鋸齒的 WebGL 渲染器。
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7)); // 限制像素比例以平衡畫質與效能。
    this.renderer.setSize(window.innerWidth, window.innerHeight); // 將渲染畫布設為視窗大小。
    this.renderer.shadowMap.enabled = true; // 啟用場景柔和陰影。
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 使用柔和的陰影過濾方式。
    this.renderer.outputEncoding = THREE.sRGBEncoding; // 以標準 sRGB 色彩空間輸出。
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; // 使用電影色調映射壓低高光並保留顏色層次。
    this.renderer.toneMappingExposure = 0.78; // 降低整體曝光使平台、人物和水面更容易辨識。
    this.renderer.domElement.id = "three-scene"; // 設定渲染畫布識別名稱。
    container.insertBefore(this.renderer.domElement, container.firstChild); // 將 3D 畫布放在網頁內容底層。
    this.raycaster = new THREE.Raycaster(); // 建立用於滑鼠地面點擊的射線。
    this.pointer = new THREE.Vector2(); // 建立標準化的滑鼠座標。
    this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.46); // 建立平台表面的水平射線相交平面。
    this.clock = new THREE.Clock(); // 建立場景更新時鐘。
    this.viewSize = 38; // 設定滑鼠滾輪縮放的預設鏡頭距離。
    this.pitch = THREE.MathUtils.degToRad(49); // 設定初始俯視角度。
    this.yaw = 0; // 設定鏡頭水平旋轉角度。
    this.lookTarget = new THREE.Vector3(-12, 0, 0); // 設定鏡頭平滑追蹤的目標位置。
    this.pointerStart = null; // 保存滑鼠拖曳的起點。
    this.pointerLast = null; // 保存上一次滑鼠位置。
    this.pointerDragged = false; // 記錄本次點擊是否已經拖動鏡頭。
    this.player = null; // 初始化玩家角色參照。
    this.playerTarget = null; // 初始化玩家自動尋路目的地。
    this.routeQueue = []; // 初始化跨平台行走路線的中繼點。
    this.pendingPoint = null; // 初始化抵達後要開啟的題目編號。
    this.onArrive = null; // 初始化抵達題目位置時的回呼函式。
    this.onToast = null; // 初始化提示訊息回呼函式。
    this.answered = [false, false, false, false, false, false]; // 保存六個數學題的答對進度。
    this.stampPositions = [new THREE.Vector3(-15, 0.49, 0), new THREE.Vector3(-8, 0.49, 0), new THREE.Vector3(0, 0.49, 0), new THREE.Vector3(8, 0.49, 0), new THREE.Vector3(15, 0.49, 0), new THREE.Vector3(12, 0.49, 2)]; // 保存六個平台上的集點座標。
    this.quizMarkers = []; // 保存五個地面橘色答題圓圈。
    this.npcs = []; // 保存需要持續移動的行人與自行車。
    this.remotePlayers = new Map(); // 以伺服器連線識別碼保存其他線上玩家模型。
    this.obstacles = []; // 保存限制玩家移動的障礙物。
    this.createLights(); // 建立自然光與柔和陰影光源。
    this.createPark(); // 建立水面、平台、橋、樹木、長椅與路燈。
    this.updateCamera(1); // 設定初始鏡頭位置。
  } // 結束場景建構函式。
  material(color, roughness) { // 建立具有指定顏色與粗糙度的標準材質。
    return new THREE.MeshStandardMaterial({ color, roughness: roughness === undefined ? 0.78 : roughness, flatShading: true }); // 回傳低多邊形風格的標準材質。
  } // 結束材質建立函式。
  mesh(geometry, material, position, parent) { // 建立有陰影效果並加入指定群組的網格物件。
    const object = new THREE.Mesh(geometry, material); // 建立 Three.js 網格。
    object.position.set(position.x, position.y, position.z); // 設定物件的世界座標。
    object.castShadow = true; // 讓物件投射柔和陰影。
    object.receiveShadow = true; // 讓物件接收其他物件的陰影。
    (parent || this.scene).add(object); // 將物件加入指定群組或場景。
    return object; // 回傳新建物件以供調整。
  } // 結束網格建立函式。
  box(width, height, depth, color, position, parent) { // 建立指定大小與顏色的立方體。
    return this.mesh(new THREE.BoxGeometry(width, height, depth), this.material(color), position, parent); // 建立並回傳立方體網格。
  } // 結束立方體建立函式。
  sphere(radius, color, position, parent, detail) { // 建立低多邊形球體或多面體。
    const geometry = new THREE.IcosahedronGeometry(radius, detail === undefined ? 1 : detail); // 以二十面體幾何建立低多邊形外觀。
    return this.mesh(geometry, this.material(color), position, parent); // 建立並回傳多面體網格。
  } // 結束多面球建立函式。
  cylinder(radiusTop, radiusBottom, height, color, position, parent, sides) { // 建立低多邊形圓柱體。
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, sides || 8); // 建立具有少量側面的圓柱幾何。
    return this.mesh(geometry, this.material(color), position, parent); // 建立並回傳圓柱網格。
  } // 結束圓柱建立函式。
  createLights() { // 建立環境光與投射陰影的主光源。
    this.scene.add(new THREE.HemisphereLight("#dce8df", "#718c7f", 0.52)); // 建立降低亮度的天空與地面環境光。
    const sunlight = new THREE.DirectionalLight("#f4e3bf", 0.85); // 建立柔和且不過曝的暖色方向光。
    sunlight.position.set(-16, 29, 18); // 設定陽光由左上方照射。
    sunlight.castShadow = true; // 啟用方向光的陰影投射。
    sunlight.shadow.mapSize.set(2048, 2048); // 提高陰影貼圖解析度。
    sunlight.shadow.camera.left = -34; // 設定陰影攝影機左側範圍。
    sunlight.shadow.camera.right = 34; // 設定陰影攝影機右側範圍。
    sunlight.shadow.camera.top = 30; // 設定陰影攝影機上側範圍。
    sunlight.shadow.camera.bottom = -30; // 設定陰影攝影機下側範圍。
    sunlight.shadow.bias = -0.0004; // 減少陰影表面產生的斑點。
    this.scene.add(sunlight); // 將方向光加入場景。
  } // 結束光源建立函式。
  createPark() { // 建立淡藍色湖水、三座平台、橋與公園裝飾。
    const water = this.mesh(new THREE.PlaneGeometry(240, 150), this.material("#559ca8", 0.52), { x: 0, y: -0.48, z: 0 }); // 建立顏色較沉穩且帶有對比的藍綠色水面。
    water.rotation.x = -Math.PI / 2; // 將水面旋轉為水平平面。
    this.box(240, 0.18, 150, "#4c8993", { x: 0, y: -0.61, z: 0 }); // 在水面下方補上較深色的厚實湖底。
    [-12, 0, 12].forEach((centerX) => this.createPlatform(centerX)); // 建立三座彼此相連的方形平台。
    this.createBridge(-6); // 建立左側平台與中央平台之間的橋。
    this.createBridge(6); // 建立中央平台與右側平台之間的橋。
    [-12, 0, 12].forEach((centerX, index) => this.decoratePlatform(centerX, index)); // 為每座平台加入樹木、長椅與路燈。
    this.stampPositions.forEach((point, index) => this.createMarker(point, index)); // 在六個位置建立空心橘色答題圓圈。
    this.createNpc({ x: -14, z: 1.35 }, { x: -8.1, z: 1.35 }, false, "#5c93d6"); // 建立沿左側步道行走的路人。
    this.createNpc({ x: -1.7, z: -1.25 }, { x: 5.4, z: -1.25 }, true, "#e07c5a"); // 建立騎自行車經過中央平台與橋的路人。
    this.createNpc({ x: 8.3, z: 1.15 }, { x: 15.6, z: 1.15 }, false, "#ac72c8"); // 建立沿右側步道行走的路人。
  } // 結束公園場景建立函式。
  createPlatform(centerX) { // 建立方形浮台與側面的黃黑警示斜紋。
    this.box(10, 0.9, 10, "#e5d9bb", { x: centerX, y: -0.02, z: 0 }); // 建立方形平台的厚實側面。
    this.box(9.92, 0.13, 9.92, "#e8d8ae", { x: centerX, y: 0.47, z: 0 }); // 在平台頂部鋪設淺色木質地面。
    for (let offset = -4.7; offset <= 4.7; offset += 0.72) { // 沿平台四周排列黃黑相間的警示條。
      const shade = Math.round((offset + 5) / 0.72) % 2 === 0 ? "#f8c943" : "#242e35"; // 交錯選取黃色與黑色。
      this.box(0.48, 0.3, 0.045, shade, { x: centerX + offset, y: 0.15, z: 5.025 }); // 裝飾平台靠前側面的警示條。
      this.box(0.48, 0.3, 0.045, shade, { x: centerX + offset, y: 0.15, z: -5.025 }); // 裝飾平台靠後側面的警示條。
      this.box(0.045, 0.3, 0.48, shade, { x: centerX + 5.025, y: 0.15, z: offset }); // 裝飾平台右側面的警示條。
      this.box(0.045, 0.3, 0.48, shade, { x: centerX - 5.025, y: 0.15, z: offset }); // 裝飾平台左側面的警示條。
    } // 結束平台警示條排列。
  } // 結束平台建立函式。
  createBridge(centerX) { // 建立黃色欄杆橋與木板橋面。
    this.box(2.5, 0.65, 3.25, "#c7a779", { x: centerX, y: 0.12, z: 0 }); // 建立連接平台的橋面底座。
    this.box(2.35, 0.12, 3.15, "#e5c99a", { x: centerX, y: 0.5, z: 0 }); // 在橋面鋪設淺木色面板。
    for (let x = centerX - 0.82; x <= centerX + 0.82; x += 0.41) this.box(0.055, 0.035, 3.05, "#c59d68", { x, y: 0.59, z: 0 }); // 在橋面標示細窄木板接縫。
    [-1.52, 1.52].forEach((sideZ) => { // 在橋的左右側安裝黃色護欄。
      this.box(2.5, 0.1, 0.12, "#ffd34e", { x: centerX, y: 1.5, z: sideZ }); // 建立橋欄杆的水平扶手。
      for (let postX = centerX - 1.08; postX <= centerX + 1.09; postX += 0.54) this.box(0.11, 0.95, 0.12, "#f3bd35", { x: postX, y: 1.02, z: sideZ }); // 建立橋欄杆的垂直支柱。
    }); // 結束左右護欄建立。
  } // 結束橋梁建立函式。
  decoratePlatform(centerX, platformIndex) { // 在平台邊緣放置低多邊形樹木、長椅與路燈。
    const palette = platformIndex === 1 ? ["#789a61", "#9478bc", "#dc82ad"] : ["#579b70", "#68ae7b", "#83bd78"]; // 為中央平台選用紫粉色樹冠，其餘平台使用綠色系。
    this.createTree(centerX - 3.25, 3.05, palette, 0.9); // 在平台後側建立第一棵低多邊形樹。
    this.createTree(centerX + 3.25, 3.05, palette, 0.78); // 在平台後側建立第二棵低多邊形樹。
    this.createTree(centerX + 3.25, -3.2, palette, 0.72); // 在平台前側建立第三棵低多邊形樹。
    this.createBench(centerX - 2.5, -3.35); // 在平台前側建立可休憩的木製長椅。
    this.createLamp(centerX + 0.2, -3.8); // 在平台邊緣建立低多邊形路燈。
  } // 結束平台裝飾函式。
  createTree(x, z, colors, scale) { // 以圓柱樹幹和三顆多面球樹冠組成一棵低多邊形樹。
    const group = new THREE.Group(); // 建立樹木的群組。
    group.position.set(x, 0.54, z); // 設定樹木在平台上的位置。
    group.scale.setScalar(scale); // 設定樹木整體大小。
    this.scene.add(group); // 將樹木群組加入場景。
    this.cylinder(0.2, 0.28, 1.55, "#80583d", { x: 0, y: 0.78, z: 0 }, group, 7); // 建立樹木的棕色圓柱樹幹。
    this.sphere(0.86, colors[0], { x: 0, y: 1.85, z: 0 }, group, 1); // 建立樹冠中央的大型多面球。
    this.sphere(0.67, colors[1], { x: -0.48, y: 2.32, z: 0.13 }, group, 1); // 建立樹冠上方的第二顆多面球。
    this.sphere(0.57, colors[2], { x: 0.48, y: 2.3, z: -0.12 }, group, 1); // 建立樹冠上方的第三顆多面球。
    this.obstacles.push({ x, z, radius: 0.78 * scale }); // 記錄樹幹的碰撞範圍供玩家滑行避讓。
  } // 結束樹木建立函式。
  createBench(x, z) { // 以方塊與圓柱支腳組成公園長椅。
    const group = new THREE.Group(); // 建立長椅物件群組。
    group.position.set(x, 0.55, z); // 設定長椅在平台上的位置。
    this.scene.add(group); // 將長椅群組加入場景。
    this.box(1.7, 0.13, 0.52, "#b9824f", { x: 0, y: 0.48, z: 0 }, group); // 建立長椅的木製座面。
    this.box(1.7, 0.13, 0.18, "#c68d56", { x: 0, y: 0.95, z: 0.16 }, group); // 建立長椅的木製靠背。
    [-0.62, 0.62].forEach((side) => this.box(0.12, 0.52, 0.12, "#4e5551", { x: side, y: 0.23, z: 0 }, group)); // 建立長椅的兩側金屬支腳。
    this.obstacles.push({ x, z, radius: 0.95 }); // 記錄長椅碰撞範圍供玩家沿邊滑過。
  } // 結束長椅建立函式。
  createLamp(x, z) { // 建立幾何簡潔的暖黃色公園路燈。
    this.cylinder(0.09, 0.12, 2.35, "#596c70", { x, y: 1.65, z }); // 建立路燈的深灰色燈柱。
    this.box(0.68, 0.13, 0.44, "#485a5e", { x, y: 2.83, z }); // 建立路燈燈罩的上蓋。
    this.box(0.48, 0.3, 0.34, "#ffe89b", { x, y: 2.63, z }); // 建立路燈發光的淡黃色燈罩。
    this.obstacles.push({ x, z, radius: 0.38 }); // 記錄燈柱碰撞範圍避免角色穿越。
  } // 結束路燈建立函式。
  createMarker(point, index) { // 在答題位置建立空心橘色圓環與中心標記。
    const ring = this.mesh(new THREE.TorusGeometry(0.63, 0.075, 8, 32), this.material("#f28a36", 0.48), { x: point.x, y: 0.57, z: point.z }); // 建立橘色空心集點圓環。
    ring.rotation.x = Math.PI / 2; // 將圓環平放在平台表面。
    const dot = this.mesh(new THREE.CircleGeometry(0.5, 20), this.material("#f28a36", 0.6), { x: point.x, y: 0.565, z: point.z }); // 建立答對後顯示的實心橘色圓圈。
    dot.rotation.x = -Math.PI / 2; // 將實心圓片平放在平台表面。
    dot.visible = false; // 尚未答對前隱藏實心圓片。
    this.quizMarkers[index] = { ring, dot }; // 保存這個位置的空心圈和實心圈。
  } // 結束地面答題標記函式。
  createPlayer(settings) { // 建立具有可動四肢與外觀設定的玩家角色。
    const root = new THREE.Group(); // 建立玩家的位置與方向群組。
    root.position.copy(this.stampPositions[0]); // 將玩家放在第一座平台的起始位置。
    root.position.y = 0.47; // 將玩家雙腳對齊平台地面。
    this.scene.add(root); // 將玩家加入場景。
    this.player = { root, name: "旅人", avatar: null, joints: [] }; // 保存玩家群組與可動關節資料。
    this.updatePlayer(settings); // 依據設定建立角色外觀。
    this.lookTarget.copy(root.position); // 初始化鏡頭的跟隨目標。
    return root; // 回傳玩家群組。
  } // 結束玩家角色建立函式。
  capsule(radius, length, color, parent, position) { // 以圓柱與兩顆球組合膠囊形角色肢體。
    const group = new THREE.Group(); // 建立膠囊形肢體群組。
    group.position.set(position.x, position.y, position.z); // 設定膠囊形肢體的相對位置。
    this.cylinder(radius, radius, length, color, { x: 0, y: 0, z: 0 }, group, 7); // 建立膠囊形肢體的圓柱中段。
    this.sphere(radius, color, { x: 0, y: length / 2, z: 0 }, group, 1); // 建立膠囊形肢體的上端圓球。
    this.sphere(radius, color, { x: 0, y: -length / 2, z: 0 }, group, 1); // 建立膠囊形肢體的下端圓球。
    parent.add(group); // 將膠囊形肢體群組加入角色。
    return group; // 回傳可旋轉的肢體關節群組。
  } // 結束膠囊肢體建立函式。
  updatePlayer(settings) { // 更新玩家的暱稱、衣服、髮色、帽子、背包與寵物。
    if (!this.player) return; // 玩家群組尚未建立時不執行外觀更新。
    if (this.player.avatar) this.player.root.remove(this.player.avatar); // 移除舊造型以便重新套用設定。
    const avatar = new THREE.Group(); // 建立全新的玩家角色造型群組。
    this.player.root.add(avatar); // 將角色造型加入玩家位置群組。
    this.player.avatar = avatar; // 保存造型群組以供下次更新。
    this.player.name = settings.name || "旅人"; // 保存暱稱供標籤或提示使用。
    this.player.joints = []; // 清除先前的手腳動畫關節。
    const hairColor = settings.hair || "#49332d"; // 保存玩家頭髮顏色。
    this.capsule(0.23, 0.23, settings.shirt || "#f08c62", avatar, { x: 0, y: 0.9, z: 0 }); // 建立頭身比例為一比一點五的膠囊形上衣軀幹。
    const head = this.sphere(0.23, "#f0bf9d", { x: 0, y: 1.29, z: 0 }, avatar, 2); // 建立球形頭部。
    head.scale.set(1, 1.1, 0.94); // 微調頭部的圓球比例。
    this.sphere(0.22, hairColor, { x: 0, y: 1.47, z: -0.045 }, avatar, 1); // 建立角色頭頂的低多邊形頭髮。
    this.box(0.31, 0.11, 0.29, hairColor, { x: 0, y: 1.35, z: 0.18 }, avatar); // 建立瀏海以表現角色髮型。
    this.sphere(0.035, "#29333a", { x: -0.09, y: 1.31, z: 0.215 }, avatar, 1); // 建立左眼睛。
    this.sphere(0.035, "#29333a", { x: 0.09, y: 1.31, z: 0.215 }, avatar, 1); // 建立右眼睛。
    if (settings.hat) { // 依設定決定是否建立帽子。
      this.cylinder(0.2, 0.23, 0.12, "#f0b443", { x: 0, y: 1.57, z: 0 }, avatar, 7); // 建立帽子的圓柱帽身。
      this.cylinder(0.31, 0.31, 0.055, "#e4a834", { x: 0, y: 1.51, z: 0 }, avatar, 8); // 建立帽沿。
    } // 結束帽子設定判斷。
    [-0.15, 0.15].forEach((side) => { // 建立玩家左右兩隻手臂與雙腿關節。
      const arm = this.capsule(0.085, 0.35, settings.shirt || "#f08c62", avatar, { x: side * 1.7, y: 0.9, z: 0 }); // 建立連接肩部的膠囊形手臂。
      arm.rotation.z = side * -0.18; // 將手臂微微向外張開。
      this.player.joints.push({ group: arm, type: "arm", side }); // 記錄手臂群組以供前後擺動。
      const leg = this.capsule(0.095, 0.31, "#465468", avatar, { x: side, y: 0.37, z: 0 }); // 建立膠囊形雙腿。
      this.player.joints.push({ group: leg, type: "leg", side }); // 記錄腿部群組以供走路動畫。
      this.sphere(0.12, "#f0bf9d", { x: side * 1.7, y: 0.67, z: 0.03 }, avatar, 1); // 建立手臂末端的球形手掌。
      this.box(0.23, 0.12, 0.34, "#3d495b", { x: side, y: 0.1, z: 0.09 }, avatar); // 建立鞋子的立方體外觀。
    }); // 結束手臂與腿部建立迴圈。
    if (settings.backpack) { // 依設定決定是否背上背包。
      this.box(0.36, 0.43, 0.2, "#5a8d7a", { x: 0, y: 0.94, z: -0.3 }, avatar); // 建立背在身後的綠色立方體背包。
      this.box(0.24, 0.12, 0.05, "#e6c46c", { x: 0, y: 0.81, z: -0.42 }, avatar); // 加上背包的黃色扣帶。
    } // 結束背包設定判斷。
    if (settings.pet) this.createPet(avatar); // 依設定建立跟隨玩家的寵物。
  } // 結束玩家外觀更新函式。
  createPet(parent) { // 建立跟隨玩家移動的低多邊形小狗。
    const pet = new THREE.Group(); // 建立寵物群組。
    pet.position.set(-0.66, 0.08, -0.28); // 將寵物放在玩家身旁。
    parent.add(pet); // 將寵物加入玩家造型。
    const fur = "#c98c5c"; // 設定寵物的棕色毛皮。
    this.sphere(0.23, fur, { x: 0, y: 0.32, z: 0 }, pet, 1); // 建立寵物的圓球身體。
    this.sphere(0.18, fur, { x: 0, y: 0.56, z: 0.14 }, pet, 1); // 建立寵物的圓球頭部。
    this.sphere(0.075, "#392923", { x: 0, y: 0.49, z: 0.3 }, pet, 1); // 建立寵物的黑色鼻子。
    [-0.18, 0.18].forEach((side) => this.sphere(0.1, "#9d603d", { x: side, y: 0.65, z: 0.1 }, pet, 1)); // 建立寵物兩側垂下的耳朵。
    [-0.12, 0.12].forEach((side) => this.cylinder(0.055, 0.065, 0.2, fur, { x: side, y: 0.1, z: 0 }, pet, 6)); // 建立寵物的四肢。
  } // 結束寵物建立函式。
  createNpc(start, end, cyclist, color) { // 建立能沿著兩點路線往返行走或騎腳踏車的路人。
    const group = new THREE.Group(); // 建立路人移動群組。
    group.position.set(start.x, 0.52, start.z); // 設定路人起始位置。
    this.scene.add(group); // 將路人加入場景。
    const rider = new THREE.Group(); // 建立路人角色的身體群組。
    group.add(rider); // 將身體群組加入移動群組。
    this.sphere(0.18, "#efbf9e", { x: 0, y: cyclist ? 1.2 : 1.28, z: 0 }, rider, 1); // 建立路人的球形頭部。
    this.sphere(0.19, "#49342d", { x: 0, y: cyclist ? 1.34 : 1.43, z: -0.035 }, rider, 1); // 建立路人的頭髮。
    this.capsule(0.19, 0.4, color, rider, { x: 0, y: cyclist ? 0.8 : 0.9, z: 0 }); // 建立路人的膠囊形身體。
    const legLeft = this.capsule(0.075, 0.28, "#465468", rider, { x: -0.12, y: 0.34, z: 0 }); // 建立路人的左腿關節。
    const legRight = this.capsule(0.075, 0.28, "#465468", rider, { x: 0.12, y: 0.34, z: 0 }); // 建立路人的右腿關節。
    const armLeft = this.capsule(0.065, 0.3, color, rider, { x: -0.3, y: 0.85, z: 0 }); // 建立路人的左臂關節。
    const armRight = this.capsule(0.065, 0.3, color, rider, { x: 0.3, y: 0.85, z: 0 }); // 建立路人的右臂關節。
    let wheels = []; // 建立自行車輪子參照陣列。
    if (cyclist) { // 騎自行車時建立車架、車輪與把手。
      const bicycle = new THREE.Group(); // 建立自行車群組。
      bicycle.position.set(0, 0.24, 0); // 將自行車放在路人的下方。
      group.add(bicycle); // 將自行車加入移動群組。
      const wheelMaterial = new THREE.MeshStandardMaterial({ color: "#354148", roughness: 0.7 }); // 建立自行車輪胎材質。
      [-0.62, 0.62].forEach((x) => { // 建立自行車前後兩個輪子。
        const wheel = this.mesh(new THREE.TorusGeometry(0.32, 0.045, 7, 14), wheelMaterial, { x, y: 0.37, z: 0 }); // 建立低多邊形自行車輪胎。
        wheel.rotation.y = Math.PI / 2; // 將輪胎的圓面轉向騎乘者的側面。
        wheels.push(wheel); // 保存輪胎供行進時轉動。
      }); // 結束車輪建立迴圈。
      this.cylinder(0.035, 0.035, 0.87, "#e86d4f", { x: 0, y: 0.7, z: 0 }, bicycle, 6).rotation.z = Math.PI / 3; // 建立自行車的斜向車架。
      this.cylinder(0.035, 0.035, 0.87, "#e86d4f", { x: 0, y: 0.7, z: 0 }, bicycle, 6).rotation.z = -Math.PI / 3; // 建立自行車的另一側車架。
      this.cylinder(0.035, 0.035, 0.7, "#56636a", { x: 0, y: 0.69, z: 0 }, bicycle, 6).rotation.z = Math.PI / 2; // 建立連接前後輪的橫向車架。
      this.cylinder(0.04, 0.04, 0.42, "#454b4d", { x: 0.44, y: 0.92, z: 0 }, bicycle, 6).rotation.z = Math.PI / 4; // 建立自行車的前叉與把手。
      rider.position.y = -0.19; // 讓騎士坐在自行車座墊上。
      armLeft.rotation.x = -0.9; // 讓騎士左手向前握住把手。
      armRight.rotation.x = -0.9; // 讓騎士右手向前握住把手。
    } else { // 步行時將手臂自然下垂。
      armLeft.rotation.z = 0.12; // 微調行人的左手位置。
      armRight.rotation.z = -0.12; // 微調行人的右手位置。
    } // 結束自行車與步行角色判斷。
    this.npcs.push({ group, rider, start, end, cyclist, wheels, legs: [legLeft, legRight], arms: [armLeft, armRight], time: Math.random() * Math.PI * 2, speed: cyclist ? 0.65 : 0.43 }); // 保存路線與角色動畫資料。
  } // 結束路人建立函式。
  setQuizPoints(points) { // 更新題目標籤所使用的場景位置。
    this.quizPoints = points; // 保存每個題目的編號、名稱與平台位置。
  } // 結束題目位置更新函式。
  setRemotePlayers(players, localId) { // 將伺服器上的玩家清單同步為其他玩家模型。
    const activeIds = new Set(players.filter((player) => player.id !== localId).map((player) => player.id)); // 蒐集除本機玩家外的有效連線識別碼。
    this.remotePlayers.forEach((remote, id) => { if (!activeIds.has(id)) { this.scene.remove(remote.group); this.remotePlayers.delete(id); } }); // 移除已離線的玩家模型。
    players.forEach((player) => { // 逐一更新伺服器傳來的玩家位置。
      if (player.id === localId || !Number.isFinite(player.x) || !Number.isFinite(player.z) || !Number.isFinite(player.facing)) return; // 跳過本機角色與無效座標。
      let remote = this.remotePlayers.get(player.id); // 查找已存在的玩家模型。
      if (!remote) { // 首次看到玩家時建立模型。
        const group = new THREE.Group(); // 建立其他玩家的移動群組。
        const colors = ["#4c82a8", "#b46550", "#8c6aaa", "#56896b", "#bd904b", "#526e91"]; // 提供六種不同角色上衣顏色。
        const shirt = colors[Math.abs(player.characterId || 0) % colors.length]; // 依角色編號選擇模型上衣顏色。
        const body = this.capsule(0.21, 0.25, shirt, group, { x: 0, y: 0.9, z: 0 }); // 建立其他玩家的膠囊形身體並保存外觀參照。
        this.sphere(0.22, "#d5a78c", { x: 0, y: 1.27, z: 0 }, group, 2); // 建立其他玩家的圓球頭部。
        const hair = this.sphere(0.21, "#43352e", { x: 0, y: 1.45, z: -0.04 }, group, 1); // 建立其他玩家的多面體頭髮並保存外觀參照。
        [-0.14, 0.14].forEach((side) => this.capsule(0.075, 0.3, "#465468", group, { x: side, y: 0.37, z: 0 })); // 建立其他玩家的雙腿。
        [-0.31, 0.31].forEach((side) => this.capsule(0.065, 0.3, shirt, group, { x: side, y: 0.86, z: 0 })); // 建立其他玩家的雙臂。
        this.scene.add(group); // 將其他玩家模型加入場景。
        remote = { group, body, hair, nickname: player.nickname }; // 保存玩家模型、外觀網格與暱稱。
        this.remotePlayers.set(player.id, remote); // 將模型存入玩家集合。
      } // 結束首次建立玩家模型。
      remote.nickname = player.nickname; // 更新玩家暱稱供畫面標籤顯示。
      remote.target = new THREE.Vector3(player.x, 0.47, player.z); // 設定玩家模型的平滑移動目標。
      remote.facing = player.facing; // 保存玩家面向角度。
    }); // 結束伺服器玩家清單更新。
  } // 結束其他玩家同步函式。
  updateRemoteAppearance(id, appearance) { // 更新其他玩家透過 MP 自訂訊息分享的顏色。
    const remote = this.remotePlayers.get(id); // 取得指定線上玩家模型。
    if (!remote || !appearance || typeof appearance !== "object") return; // 玩家模型或外觀資料無效時停止更新。
    if (typeof appearance.shirt === "string" && /^#[0-9a-f]{6}$/i.test(appearance.shirt)) remote.body.traverse((part) => { if (part.material && part.material.color) part.material.color.set(appearance.shirt); }); // 僅接受合法十六進位上衣顏色。
    if (typeof appearance.hair === "string" && /^#[0-9a-f]{6}$/i.test(appearance.hair)) remote.hair.material.color.set(appearance.hair); // 僅接受合法十六進位頭髮顏色。
  } // 結束其他玩家外觀更新函式。
  setPointComplete(index, completed) { // 將答對的空心橘圈改為實心橘圈。
    const marker = this.quizMarkers[index]; // 取得指定題目的場景標記。
    if (!marker) return; // 找不到標記時不執行更新。
    marker.dot.visible = completed; // 顯示或隱藏圓圈內的橘色實心圓。
  } // 結束標記完成狀態更新函式。
  supported(x, z) { // 判斷座標是否位於三座平台或連接橋面。
    const onPlatform = [-12, 0, 12].some((center) => Math.abs(x - center) <= 4.62 && Math.abs(z) <= 4.62); // 檢查玩家是否位於平台安全範圍。
    const onBridge = (Math.abs(x) >= 4.6 && Math.abs(x) <= 7.4 && Math.abs(z) <= 1.34); // 檢查玩家是否位於橋面安全範圍。
    return onPlatform || onBridge; // 僅允許玩家留在平台或橋面上。
  } // 結束可行走範圍判斷函式。
  clearOfObstacles(x, z) { // 判斷角色周圍是否避開樹木、長椅或路燈。
    return this.obstacles.every((obstacle) => Math.hypot(x - obstacle.x, z - obstacle.z) >= obstacle.radius + 0.34); // 確保角色與所有障礙物保持足夠距離。
  } // 結束障礙物碰撞判斷函式。
  movePlayer(direction, delta, automatic) { // 依照移動向量、場景邊界與障礙物更新玩家位置。
    if (!this.player) return; // 玩家尚未建立時不處理移動。
    const speed = 3.35; // 設定玩家每秒移動距離。
    const x = this.player.root.position.x; // 讀取玩家目前的水平座標。
    const z = this.player.root.position.z; // 讀取玩家目前的深度座標。
    const dx = direction.x * speed * delta; // 計算本次更新的水平位移。
    const dz = direction.y * speed * delta; // 計算本次更新的深度位移。
    let moved = false; // 初始化本次更新是否移動的旗標。
    if (this.supported(x + dx, z) && this.clearOfObstacles(x + dx, z)) { this.player.root.position.x += dx; moved = true; } // 先嘗試水平移動以便沿障礙邊緣滑行。
    if (this.supported(this.player.root.position.x, z + dz) && this.clearOfObstacles(this.player.root.position.x, z + dz)) { this.player.root.position.z += dz; moved = true; } // 再嘗試深度移動以提供沿障礙邊緣滑行效果。
    if (moved) { // 角色有實際移動時更新面向與自動導航狀態。
      this.player.root.rotation.y = Math.atan2(direction.x, direction.y); // 讓角色面向移動方向。
      if (!automatic) this.playerTarget = null; // 手動操作時取消自動導航目標。
      if (!automatic) this.routeQueue = []; // 手動操作時清除跨平台自動路線。
      if (!automatic) this.pendingPoint = null; // 手動操作時取消自動觸發的答題位置。
    } // 結束移動成功判斷。
    this.player.moving = moved; // 保存角色目前是否在移動以控制走路動畫。
  } // 結束玩家移動函式。
  navigateTo(position, pointIndex) { // 設定玩家自動移動的目的地與抵達後的題目。
    const target = new THREE.Vector3(position.x, 0.47, position.z); // 建立帶有平台高度的目的地。
    if (!this.supported(target.x, target.z)) { // 確認目的地在平台或橋上。
      if (this.onToast) this.onToast("目的地不在平台或橋面上"); // 顯示無效目的地的原因。
      return; // 不接受水面上的移動目的地。
    } // 結束目的地安全範圍檢查。
    const currentRegion = this.player.root.position.x < -6 ? -1 : this.player.root.position.x > 6 ? 1 : 0; // 判斷玩家所在的平台區域。
    const targetRegion = target.x < -6 ? -1 : target.x > 6 ? 1 : 0; // 判斷目的地所在的平台區域。
    const step = Math.sign(targetRegion - currentRegion); // 計算跨平台的行進方向。
    this.routeQueue = []; // 清除先前的自動導航中繼點。
    for (let region = currentRegion; region !== targetRegion; region += step) { // 逐一加入跨越每座橋的中繼點。
      const bridgeX = Math.min(region, region + step) === -1 ? -6 : 6; // 選擇連接下一座平台的橋樑中心。
      this.routeQueue.push(new THREE.Vector3(bridgeX, 0.47, 0)); // 將橋樑中心加入安全行走路線。
    } // 結束跨平台路線建立。
    this.routeQueue.push(target); // 將實際點擊位置設為路線最後一個目的地。
    this.playerTarget = this.routeQueue.shift(); // 開始前往第一個中繼點或最終目的地。
    this.pendingPoint = Number.isInteger(pointIndex) ? pointIndex : null; // 記錄抵達後要開啟的題目編號。
    if (this.onToast) this.onToast("正在前往目的地…"); // 顯示角色正在移動的提示。
  } // 結束自動導航設定函式。
  createPlayerMovement() { // 以射線將滑鼠座標轉換成有效的地面目的地。
    this.raycaster.setFromCamera(this.pointer, this.camera); // 將目前的螢幕滑鼠位置轉換為世界射線。
    const point = new THREE.Vector3(); // 建立儲存射線相交座標的向量。
    if (!this.raycaster.ray.intersectPlane(this.ground, point)) return; // 射線沒有碰到地面時不執行移動。
    if (!this.supported(point.x, point.z)) { // 檢查點擊位置是否在平台或橋面。
      if (this.onToast) this.onToast("角色只能行走在平台與橋上"); // 顯示不能走到水面的提示。
      return; // 拒絕水面上的移動位置。
    } // 結束點擊位置安全檢查。
    this.navigateTo(point, null); // 將玩家目的地設為點擊的地面位置。
  } // 結束滑鼠射線移動函式。
  beginPointer(x, y) { // 開始記錄滑鼠左鍵按下的位置。
    this.pointerStart = { x, y }; // 保存滑鼠按下的初始座標。
    this.pointerLast = { x, y }; // 初始化上一個滑鼠位置。
    this.pointerDragged = false; // 重設鏡頭拖曳狀態。
  } // 結束滑鼠按下記錄函式。
  movePointer(x, y, dragging) { // 依滑鼠移動更新鏡頭方向或俯角。
    if (dragging && this.pointerLast && this.pointerStart) { // 左鍵按住時將滑鼠移動解讀為鏡頭旋轉。
      const dx = x - this.pointerLast.x; // 計算滑鼠水平位移。
      const dy = y - this.pointerLast.y; // 計算滑鼠垂直位移。
      if (Math.hypot(x - this.pointerStart.x, y - this.pointerStart.y) > 4) this.pointerDragged = true; // 超過閾值時將操作視為鏡頭拖曳。
      if (this.pointerDragged) { // 只有實際拖動後才轉動鏡頭。
        this.yaw -= dx * 0.006; // 依水平位移旋轉鏡頭方向。
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0045, THREE.MathUtils.degToRad(15), THREE.MathUtils.degToRad(60)); // 將俯視角限制在十五至六十度之間。
      } // 結束拖曳旋轉。
    } else if (!this.pointerStart) { // 未按下滑鼠時依游標高度調整俯視角度。
      const amount = THREE.MathUtils.clamp(y / Math.max(window.innerHeight, 1), 0, 1); // 計算滑鼠在視窗中的垂直位置比例。
      this.pitch = THREE.MathUtils.degToRad(60 - amount * 45); // 將滑鼠上下位置映射到六十至十五度。
    } // 結束游標俯角調整。
    this.pointerLast = { x, y }; // 保存目前滑鼠位置供下次計算。
  } // 結束滑鼠移動函式。
  endPointer() { // 結束滑鼠拖曳並回傳是否為點擊。
    const clicked = this.pointerStart !== null && !this.pointerDragged; // 檢查本次操作是否只是點擊而非鏡頭拖曳。
    this.pointerStart = null; // 清除滑鼠按下位置。
    this.pointerLast = null; // 清除上一個滑鼠位置。
    this.pointerDragged = false; // 重設鏡頭拖曳旗標。
    return clicked; // 回傳是否應該執行地面點擊。
  } // 結束滑鼠放開函式。
  clickGround(x, y) { // 將頁面座標轉成 Three.js Raycaster 射線並移動玩家。
    this.pointer.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1); // 將滑鼠頁面座標標準化。
    this.createPlayerMovement(); // 執行地面射線判斷與玩家目的地設定。
  } // 結束地面點擊函式。
  getCameraForward() { // 取得鏡頭相對於地面的前方單位向量。
    return new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw)); // 回傳依鏡頭水平旋轉角度計算的前方方向。
  } // 結束鏡頭方向函式。
  zoom(delta) { // 以滑鼠滾輪調整透視攝影機觀察距離。
    this.viewSize = THREE.MathUtils.clamp(this.viewSize * (delta > 0 ? 1.075 : 0.93), 16, 80); // 限制鏡頭縮放距離並更新 viewSize。
  } // 結束鏡頭縮放函式。
  updateCamera(delta) { // 以平滑方式讓透視攝影機跟隨玩家位置。
    if (this.player) this.lookTarget.lerp(this.player.root.position, Math.min(1, delta * 3.4)); // 緩慢平移鏡頭追蹤中心點。
    const horizontal = this.viewSize * Math.cos(this.pitch); // 依俯角計算鏡頭的水平距離。
    const vertical = this.viewSize * Math.sin(this.pitch); // 依俯角計算鏡頭的垂直高度。
    const desired = new THREE.Vector3(this.lookTarget.x + Math.sin(this.yaw) * horizontal, this.lookTarget.y + vertical, this.lookTarget.z + Math.cos(this.yaw) * horizontal); // 計算鏡頭的目標位置。
    this.camera.position.lerp(desired, Math.min(1, delta * 4.5)); // 平滑移動攝影機至目標位置。
    this.camera.lookAt(this.lookTarget.x, this.lookTarget.y + 0.15, this.lookTarget.z); // 讓攝影機持續看向玩家附近。
  } // 結束鏡頭追蹤函式。
  update(delta) { // 更新自動移動、行人動畫與 Three.js 渲染。
    if (!this.player) return; // 玩家尚未建立時不執行場景更新。
    if (this.playerTarget) { // 玩家正在自動前往目的地時更新路徑。
      const direction = new THREE.Vector2(this.playerTarget.x - this.player.root.position.x, this.playerTarget.z - this.player.root.position.z); // 計算玩家到目的地的方向。
      const distance = direction.length(); // 計算玩家到目的地的距離。
      if (distance < 0.18) { // 玩家抵達目的地時停止並觸發題目。
        if (this.routeQueue.length > 0) { // 尚有跨平台路線中繼點時繼續前進。
          this.playerTarget = this.routeQueue.shift(); // 設定下一個橋樑或最終目的地。
        } else { // 抵達最後一個目的地時停止並觸發題目。
          const point = this.pendingPoint; // 暫存抵達位置要開啟的題目編號。
          this.playerTarget = null; // 清除自動導航目標。
          this.player.moving = false; // 停止走路動畫。
          if (point !== null && this.onArrive) this.onArrive(point); // 角色到達指定答題點時開啟題目。
        } // 結束中繼點與目的地判斷。
      } else { // 玩家尚未抵達時持續移動。
        direction.normalize(); // 將移動方向轉為單位向量。
        this.movePlayer(direction, Math.min(delta, distance / 3.35), true); // 將角色往目的地移動並避免超越終點。
      } // 結束目的地抵達判斷。
    } // 結束自動導航更新。
    const time = this.clock.elapsedTime; // 取得連續累計的動畫時間。
    if (this.player.avatar) { // 更新玩家手腳的走路擺動。
      const amplitude = this.player.moving ? 0.62 : 0.035; // 移動時加大擺動，靜止時保留微小呼吸動作。
      this.player.joints.forEach((joint) => { // 逐一更新玩家的手臂與腿部關節。
        const phase = time * 8 + (joint.side < 0 ? Math.PI : 0); // 設定左右肢體交替擺動的相位。
        joint.group.rotation.x = Math.sin(phase) * amplitude * (joint.type === "arm" ? -1 : 1); // 讓手臂和腿部以相反方向前後擺動。
      }); // 結束玩家肢體動畫迴圈。
    } // 結束玩家動畫更新。
    this.npcs.forEach((npc) => { // 更新行人與自行車的往返路線。
      npc.time += delta * npc.speed; // 根據行走速度推進路線時間。
      const wave = (Math.sin(npc.time) + 1) / 2; // 使用平滑往返波計算路線進度。
      npc.group.position.x = THREE.MathUtils.lerp(npc.start.x, npc.end.x, wave); // 更新行人的水平座標。
      npc.group.position.z = THREE.MathUtils.lerp(npc.start.z, npc.end.z, wave); // 更新行人的深度座標。
      npc.group.rotation.y = Math.cos(npc.time) >= 0 ? Math.PI / 2 : -Math.PI / 2; // 依移動方向調整人物面向。
      npc.legs[0].rotation.x = Math.sin(npc.time * 8) * 0.52; // 擺動路人的左腿。
      npc.legs[1].rotation.x = Math.sin(npc.time * 8 + Math.PI) * 0.52; // 擺動路人的右腿。
      npc.arms[0].rotation.x = Math.sin(npc.time * 8 + Math.PI) * 0.4; // 擺動路人的左臂。
      npc.arms[1].rotation.x = Math.sin(npc.time * 8) * 0.4; // 擺動路人的右臂。
      npc.wheels.forEach((wheel) => { wheel.rotation.x += delta * npc.speed * 3; }); // 轉動自行車的兩個輪子。
    }); // 結束行人動畫迴圈。
    this.remotePlayers.forEach((remote) => { if (remote.target) remote.group.position.lerp(remote.target, Math.min(1, delta * 12)); remote.group.rotation.y = remote.facing; }); // 平滑更新其他玩家位置並同步角色面向。
    this.updateCamera(delta); // 平滑更新跟隨玩家的攝影機。
    this.renderer.render(this.scene, this.camera); // 以 Three.js 將公園場景繪製到畫布。
  } // 結束場景更新函式。
  projectPoint(x, y, z) { // 將三維世界座標投影為螢幕上的標籤位置。
    const position = new THREE.Vector3(x, y, z).project(this.camera); // 將世界位置投影到標準化螢幕座標。
    return { x: (position.x * 0.5 + 0.5) * window.innerWidth, y: (-position.y * 0.5 + 0.5) * window.innerHeight, visible: position.z > -1 && position.z < 1 && Math.abs(position.x) <= 1 && Math.abs(position.y) <= 1 }; // 回傳像素座標與攝影機可見狀態。
  } // 結束三維座標投影函式。
  resize(width, height) { // 更新視窗尺寸改變後的攝影機比例與渲染器大小。
    this.camera.aspect = width / Math.max(height, 1); // 更新攝影機的畫面長寬比。
    this.camera.updateProjectionMatrix(); // 更新透視攝影機投影矩陣。
    this.renderer.setSize(width, height); // 調整 Three.js 畫布尺寸。
  } // 結束視窗尺寸更新函式。
  dispose() { // 釋放場景渲染器與 WebGL 資源。
    this.renderer.dispose(); // 釋放 Three.js 渲染器資源。
    this.renderer.domElement.remove(); // 移除 Three.js 場景畫布。
  } // 結束資源釋放函式。
} // 結束湖畔公園場景類別。
