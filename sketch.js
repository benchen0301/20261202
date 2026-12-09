// 設定老師全班共用多人伺服器的固定連線網址。
const SERVER_URL = 'https://cfchen58.synology.me:3443'; // 使用指定的老師共用伺服器網址。
// 使用 p5.js 實例模式管理整個遊戲的畫面、介面與輸入事件。
const parkSketch = (p) => { // 建立獨立的 p5 實例，避免污染全域名稱。
  let park; // 保存 Three.js 場景控制器。
  let overlay; // 保存繪製介面的透明 p5 畫布。
  let player; // 保存玩家角色。
  let moveVector; // 保存目前鍵盤控制的移動方向。
  let quizPanel; // 保存目前顯示的問答視窗。
  let toast; // 保存移動或完成提示文字。
  let nameInput; // 保存玩家暱稱輸入欄位。
  let shirtInput; // 保存上衣顏色選擇器。
  let hairInput; // 保存頭髮顏色選擇器。
  let hatInput; // 保存帽子選項。
  let backpackInput; // 保存背包選項。
  let petInput; // 保存寵物選項。
  let roleInput; // 保存角色編號輸入欄位。
  let connectionStatus; // 保存多人伺服器的連線狀態。
  let leaderboard; // 保存排行榜容器。
  let chatLog; // 保存多人聊天訊息區。
  let chatInput; // 保存聊天輸入欄位。
  let remoteAppearance; // 暫存其他玩家透過 MP 傳送的外觀設定。
  let questionAttempts; // 保存各題作答次數以統計第一次答對題數。
  let questionVariant; // 保存各個地點下一次應顯示的題目版本。
  let firstTryCorrectCount = 0; // 保存第一次作答就答對的題數。
  let questions; // 保存六個集點位置的數學題目。
  p.setup = () => { // 設定畫布、場景、角色與介面。
    overlay = p.createCanvas(window.innerWidth, window.innerHeight); // 建立覆蓋在 3D 場景上方的 p5 畫布。
    overlay.position(0, 0); // 將介面畫布固定在視窗左上角。
    overlay.style("pointer-events", "none"); // 讓滑鼠事件穿透畫布並交給 Three.js 場景處理。
    overlay.style("position", "fixed"); // 讓畫布在視窗捲動時仍維持固定位置。
    p.textFont("system-ui, sans-serif"); // 使用系統字型顯示繁體中文介面。
    park = new ParkScene(document.body); // 建立 Three.js 場景並將其畫布放入網頁。
    player = park.createPlayer({ name: "旅人", shirt: "#f08c62", hair: "#49332d", hat: false, backpack: false, pet: false }); // 建立預設玩家角色。
    moveVector = new THREE.Vector2(0, 0); // 初始化鍵盤移動向量。
    questions = [ // 建立六道不同的四選一數學題目。
      { title: "水岸入口", question: "18 ÷ 3 + 4 = ？", choices: ["8", "10", "6", "12"], answer: 1, alternates: [{ question: "24 ÷ 6 + 9 = ？", choices: ["15", "13", "12", "14"], answer: 1 }, { question: "8 × 3 − 7 = ？", choices: ["18", "17", "19", "21"], answer: 1 }], info: "沿著水岸步道前進，欣賞清澈的湖面與微風。" }, // 設定第一個地點的題目、替換題與介紹。
      { title: "楓葉平台", question: "7 × 6 − 8 = ？", choices: ["34", "42", "40", "36"], answer: 0, alternates: [{ question: "5 × 8 − 6 = ？", choices: ["36", "34", "40", "32"], answer: 1 }, { question: "72 ÷ 8 + 2 = ？", choices: ["11", "9", "12", "10"], answer: 0 }], info: "楓葉平台是散步休憩的好地方，別忘了看看周圍的樹木。" }, // 設定第二個地點的題目、替換題與介紹。
      { title: "中央花園", question: "45 ÷ 5 + 13 = ？", choices: ["18", "22", "20", "17"], answer: 1, alternates: [{ question: "6 × 5 − 7 = ？", choices: ["24", "23", "20", "22"], answer: 1 }, { question: "81 ÷ 9 + 8 = ？", choices: ["16", "17", "18", "19"], answer: 1 }], info: "中央花園連接各座平台，花草與長椅都在等你探索。" }, // 設定第三個地點的題目、替換題與介紹。
      { title: "星光橋畔", question: "9 × 4 + 7 = ？", choices: ["43", "36", "45", "41"], answer: 0, alternates: [{ question: "50 − 6 × 4 = ？", choices: ["26", "24", "28", "30"], answer: 0 }, { question: "7 × 7 − 9 = ？", choices: ["42", "40", "39", "41"], answer: 1 }], info: "站在橋邊可以眺望水面，橋上的黃欄杆也很醒目。" }, // 設定第四個地點的題目、替換題與介紹。
      { title: "夕陽觀景台", question: "64 ÷ 8 + 15 = ？", choices: ["21", "23", "19", "24"], answer: 1, alternates: [{ question: "32 ÷ 4 + 19 = ？", choices: ["29", "27", "26", "28"], answer: 1 }, { question: "6 × 6 − 14 = ？", choices: ["20", "22", "24", "18"], answer: 1 }], info: "旅程終點是觀景台，集滿所有答案就完成探險！" }, // 設定第五個地點的題目、替換題與介紹。
      { title: "湖畔小徑", question: "36 ÷ 4 + 6 = ？", choices: ["13", "15", "12", "18"], answer: 1, alternates: [{ question: "7 × 5 − 12 = ？", choices: ["21", "23", "25", "22"], answer: 1 }, { question: "48 ÷ 6 + 13 = ？", choices: ["20", "21", "22", "19"], answer: 1 }], info: "沿著湖畔小徑散步，答對最後一題完成六點挑戰。" } // 設定第六個地點的題目、替換題與介紹。
    ]; // 完成題目陣列設定。
    questionAttempts = questions.map(() => 0); // 初始化六題的答題次數。
    questionVariant = questions.map(() => 0); // 初始化每個地點的題目版本。
    remoteAppearance = new Map(); // 初始化其他玩家外觀設定暫存表。
    createInterface(); // 建立玩家設定、進度與答題介面。
    park.setQuizPoints(questions.map((item, index) => ({ index, name: item.title, position: park.stampPositions[index] }))); // 將題目位置交給 3D 場景顯示。
    park.onArrive = (index) => openQuiz(index); // 角色抵達集點位置時開啟該位置的題目。
    park.onToast = (message) => showToast(message); // 接收場景傳來的移動狀態提示。
    connectMultiplayer(); // 使用老師提供的 MP 工具連線共用伺服器。
    p.frameRate(60); // 將 p5 主迴圈更新速率設定為每秒六十格。
  }; // 結束 p5 設定函式。
  const createInterface = () => { // 建立所有 HTML 操作介面。
    const root = document.createElement("main"); // 建立介面根容器。
    root.id = "game-ui"; // 設定介面根容器識別名稱。
    root.innerHTML = `<section class="hud"><div class="brand">湖畔方塊公園 <span>探索・答題・漫遊</span></div><div id="progress" class="progress"></div><div id="complete" class="complete" hidden>🎉 六題全對，探險完成！</div></section><section class="settings"><h2>角色設定</h2><label>暱稱<input id="player-name" maxlength="12" value="旅人" /></label><label>角色編號<input id="role-id" type="number" min="0" max="5" step="1" value="0" /></label><label>上衣<input id="shirt-color" type="color" value="#f08c62" /></label><label>頭髮<input id="hair-color" type="color" value="#49332d" /></label><label class="check"><input id="player-hat" type="checkbox" />戴帽子</label><label class="check"><input id="player-backpack" type="checkbox" />背背包</label><label class="check"><input id="player-pet" type="checkbox" />帶寵物</label><button id="apply-player">套用角色</button><div id="connection-status" class="multiplayer">多人連線：連線中</div><ol id="leaderboard" class="leaderboard"></ol><p>方向鍵 / WASD 移動・點地面前往・拖曳轉向・滾輪縮放</p></section><section class="chat-panel"><div class="chat-title">班級聊天室</div><div id="chat-log" class="chat-log" aria-live="polite"></div><form id="chat-form" class="chat-form"><input id="chat-input" maxlength="120" placeholder="輸入訊息…" autocomplete="off" /><button type="submit">送出</button></form></section><div id="stamp-labels"></div><div id="remote-labels"></div><section id="quiz-panel" class="quiz" hidden></section><div id="toast" class="toast" hidden></div>`; // 插入包含角色設定、多人狀態、排行榜與聊天室的介面結構。
    document.body.appendChild(root); // 將介面容器加入網頁。
    nameInput = root.querySelector("#player-name"); // 取得暱稱輸入欄。
    shirtInput = root.querySelector("#shirt-color"); // 取得上衣顏色選擇器。
    hairInput = root.querySelector("#hair-color"); // 取得頭髮顏色選擇器。
    hatInput = root.querySelector("#player-hat"); // 取得帽子勾選方塊。
    backpackInput = root.querySelector("#player-backpack"); // 取得背包勾選方塊。
    petInput = root.querySelector("#player-pet"); // 取得寵物勾選方塊。
    roleInput = root.querySelector("#role-id"); // 取得角色編號欄位。
    connectionStatus = root.querySelector("#connection-status"); // 取得多人連線狀態欄位。
    leaderboard = root.querySelector("#leaderboard"); // 取得排行榜清單。
    chatLog = root.querySelector("#chat-log"); // 取得聊天訊息區。
    chatInput = root.querySelector("#chat-input"); // 取得聊天輸入欄位。
    quizPanel = root.querySelector("#quiz-panel"); // 取得問答視窗。
    toast = root.querySelector("#toast"); // 取得提示訊息容器。
    root.querySelector("#apply-player").addEventListener("click", () => { // 當玩家套用角色設定時更新 3D 外觀。
      park.updatePlayer({ name: nameInput.value.trim() || "旅人", shirt: shirtInput.value, hair: hairInput.value, hat: hatInput.checked, backpack: backpackInput.checked, pet: petInput.checked }); // 將玩家設定更新至場景中的角色。
      if (window.MP) window.MP.connect(SERVER_URL, { name: nameInput.value.trim() || "旅人", look: getCharacterId(), room: "" }); // 使用 MP 工具更新暱稱與角色編號並重新加入房間。
      broadcastAppearance(); // 透過 MP 自訂訊息同步玩家外觀。
      showToast("角色設定已更新"); // 顯示設定完成提示。
    }); // 結束角色設定按鈕事件。
    root.querySelector("#chat-form").addEventListener("submit", (event) => { // 將聊天表單送至老師的多人聊天事件。
      event.preventDefault(); // 阻止表單重新載入頁面。
      const message = chatInput.value.trim(); // 取得去除前後空白的聊天內容。
      if (message && window.MP && window.MP.joined) { window.MP.chat(message); chatInput.value = ""; } // 透過 MP.chat 傳送訊息並清空輸入欄。
    }); // 結束聊天表單事件。
    refreshProgress(); // 初次繪製答題進度。
    window.addEventListener("keydown", handleKeyDown); // 註冊鍵盤按下事件。
    window.addEventListener("keyup", handleKeyUp); // 註冊鍵盤放開事件。
    window.addEventListener("pointerdown", handlePointerDown); // 註冊滑鼠按下與觸控事件。
    window.addEventListener("pointermove", handlePointerMove); // 註冊滑鼠移動事件以調整鏡頭俯角。
    window.addEventListener("pointerup", (event) => { if (!event.target.closest("#game-ui") && park.endPointer()) park.clickGround(event.clientX, event.clientY); else park.endPointer(); }); // 點擊地面時尋路，拖曳鏡頭時則只結束旋轉。
    window.addEventListener("wheel", handleWheel, { passive: false }); // 註冊滾輪縮放事件。
  }; // 結束介面建立函式。
  const refreshProgress = () => { // 更新左上角答題進度與完成提示。
    const progress = document.querySelector("#progress"); // 取得進度顯示容器。
    const done = park.answered.filter(Boolean).length; // 計算已答對的題目數量。
    progress.textContent = questions.map((item, index) => `${index + 1} ${park.answered[index] ? "✓" : "○"}`).join("　"); // 顯示六個題目的勾選狀態。
    document.querySelector("#complete").hidden = done !== questions.length; // 全部答對時顯示完成訊息。
  }; // 結束進度更新函式。
  const showToast = (message) => { // 顯示短暫的操作提示訊息。
    toast.textContent = message; // 設定提示內容。
    toast.hidden = false; // 顯示提示框。
    toast.dataset.until = String(Date.now() + 2200); // 設定提示框的隱藏時間。
  }; // 結束提示訊息函式。
  const getCharacterId = () => { // 將角色編號限制在老師伺服器支援的六種外觀範圍內。
    const value = Number(roleInput.value); // 讀取角色編號欄位數值。
    const characterId = Number.isFinite(value) ? Math.max(0, Math.min(5, Math.trunc(value))) : 0; // 將輸入值截斷並限制在零至五。
    roleInput.value = String(characterId); // 將正規化後的角色編號更新回輸入欄位。
    return characterId; // 回傳有效角色編號。
  }; // 結束角色編號檢查函式。
  const connectMultiplayer = () => { // 連線多人伺服器並註冊玩家同步事件。
    if (!window.MP) { connectionStatus.textContent = "多人連線：無法載入老師 MP 工具"; return; } // MP 工具不可用時明確顯示錯誤並停止連線。
    window.MP.on("status", (state, message) => { connectionStatus.textContent = `多人連線：${message || state}`; }); // 顯示 MP 工具回報的連線狀態。
    window.MP.on("welcome", (info) => { connectionStatus.textContent = `多人連線：已加入 ${info.room}`; window.MP.progress(park.answered.filter(Boolean).length, firstTryCorrectCount); window.MP.send("appearance-request", {}); broadcastAppearance(); }); // 加入房間後同步答題進度並交換角色外觀。
    window.MP.on("players", (list) => { const players = list.map((item) => ({ id: item.id, nickname: item.name, characterId: item.look, x: item.x, z: item.z, facing: item.r, me: item.me })); park.setRemotePlayers(players, window.MP.me); players.forEach((item) => { if (remoteAppearance.has(item.id)) park.updateRemoteAppearance(item.id, remoteAppearance.get(item.id)); }); }); // 透過 MP 玩家事件同步全班玩家的位置、面向與外觀。
    window.MP.on("chat", (message) => appendChatMessage(message)); // 顯示 MP 工具收到的班級聊天室訊息。
    window.MP.on("rank", (entries) => renderLeaderboard(entries)); // 顯示 MP 工具收到的伺服器排行榜。
    window.MP.onMessage("appearance-request", (data, from) => { if (from !== window.MP.me) broadcastAppearance(); }); // 回應新加入玩家的外觀同步請求。
    window.MP.onMessage("appearance", (data, from) => { if (from !== window.MP.me) { remoteAppearance.set(from, data); park.updateRemoteAppearance(from, data); } }); // 使用 MP 自訂訊息暫存並更新其他玩家的外觀。
    window.MP.connect(SERVER_URL, { name: nameInput.value.trim() || "旅人", look: getCharacterId(), room: "" }); // 連線至指定伺服器並使用自動班級房間。
  }; // 結束多人連線設定函式。
  const broadcastAppearance = () => { // 透過 MP 自訂訊息分享角色顏色與配件設定。
    if (window.MP && window.MP.joined) window.MP.send("appearance", { shirt: shirtInput.value, hair: hairInput.value, hat: hatInput.checked, backpack: backpackInput.checked, pet: petInput.checked }); // 廣播外觀資料而不建立自有 Socket.IO 事件。
  }; // 結束角色外觀廣播函式。
  const appendChatMessage = (message) => { // 將老師伺服器傳來的聊天訊息安全加入畫面。
    const item = document.createElement("div"); // 建立單則聊天訊息容器。
    item.className = message.sys ? "chat-message system" : "chat-message"; // 依一般訊息或系統訊息選擇樣式。
    item.textContent = message.name ? `${message.name}：${message.text}` : message.text || ""; // 使用純文字顯示訊息避免插入 HTML。
    chatLog.appendChild(item); // 將訊息加入聊天紀錄。
    while (chatLog.children.length > 30) chatLog.firstElementChild.remove(); // 限制畫面只保留最近三十則訊息。
    chatLog.scrollTop = chatLog.scrollHeight; // 自動捲動至最新訊息。
  }; // 結束聊天訊息顯示函式。
  const renderLeaderboard = (entries) => { // 顯示由伺服器排序的完賽玩家名單。
    leaderboard.replaceChildren(); // 清除前一份排行榜內容。
    if (!Array.isArray(entries)) return; // 避免非陣列的排行榜資料造成介面錯誤。
    entries.forEach((entry, index) => { // 按照伺服器排名建立玩家項目。
      const item = document.createElement("li"); // 建立單一排行榜項目。
      const order = entry.finishOrder || entry.rank || index + 1; // 讀取伺服器排名或依照清單順序顯示名次。
      const name = entry.name || entry.nickname || "玩家"; // 讀取排行榜上的玩家暱稱。
      const elapsed = Number.isFinite(entry.elapsedMs) ? entry.elapsedMs / 1000 : Number(entry.time); // 相容伺服器提供毫秒或秒數格式。
      const summary = Number.isFinite(elapsed) ? `${elapsed.toFixed(1)} 秒` : `${entry.n || entry.correct || 0} 題`; // 顯示完賽時間或答對題數。
      item.textContent = `${order}. ${name} — ${summary}`; // 以純文字顯示伺服器排行榜資料。
      leaderboard.appendChild(item); // 將玩家項目加入排行榜。
    }); // 結束排行榜項目建立迴圈。
  }; // 結束排行榜繪製函式。
  const openQuiz = (index) => { // 顯示指定位置的數學選擇題。
    if (park.answered[index]) { // 檢查題目是否已經答對。
      showToast("這個地點已經完成囉！"); // 告知玩家該題目已完成。
      return; // 避免重複作答已完成的題目。
    } // 結束已完成題目檢查。
    const item = questions[index]; // 取得目前題目的內容。
    const activeQuestion = questionVariant[index] === 0 ? item : item.alternates[questionVariant[index] - 1]; // 依該地點輪替狀態選取題目。
    quizPanel.replaceChildren(); // 清除前一題的介面內容。
    const heading = document.createElement("h2"); // 建立題目地點標題。
    heading.textContent = `${index + 1}. ${item.title}`; // 填入題目地點名稱。
    const question = document.createElement("p"); // 建立題目文字。
    question.className = "question-text"; // 設定題目文字樣式。
    question.textContent = activeQuestion.question; // 填入目前版本的數學題目。
    const choices = document.createElement("div"); // 建立答案按鈕容器。
    choices.className = "choices"; // 設定答案容器樣式。
    const result = document.createElement("p"); // 建立答題回饋文字。
    result.className = "answer-result"; // 設定答題回饋樣式。
    activeQuestion.choices.forEach((choice, choiceIndex) => { // 為目前題目的每個答案建立按鈕。
      const button = document.createElement("button"); // 建立單一答案按鈕。
      button.textContent = `${String.fromCharCode(65 + choiceIndex)}. ${choice}`; // 顯示選項英文字母與數值。
      button.addEventListener("click", () => { // 處理玩家選擇的答案。
        questionAttempts[index] += 1; // 記錄玩家在本題的作答次數。
        if (choiceIndex === activeQuestion.answer) { // 判斷玩家是否答對。
          park.answered[index] = true; // 將答對的題目標記為完成。
          if (questionAttempts[index] === 1) firstTryCorrectCount += 1; // 僅將第一次就答對的題目列入統計。
          park.setPointComplete(index, true); // 將地上的空心圈改為實心橘色。
          result.textContent = "✓ 答對了！"; // 顯示答對符號與訊息。
          result.className = "answer-result correct"; // 設定答對的綠色回饋樣式。
          choices.querySelectorAll("button").forEach((option) => { option.disabled = true; }); // 暫停其他答案按鈕。
          refreshProgress(); // 立即更新左上角進度。
          if (window.MP && window.MP.joined) window.MP.progress(park.answered.filter(Boolean).length, firstTryCorrectCount); // 透過 MP.progress 回報答對題數與首次答對題數。
          setTimeout(() => { quizPanel.hidden = true; }, 1100); // 短暫顯示答對訊息後關閉題目。
        } else { // 處理答錯的答案並準備下一個版本。
          questionVariant[index] = (questionVariant[index] + 1) % (item.alternates.length + 1); // 下次抵達此地點時輪替到另一題。
          quizPanel.hidden = true; // 答錯後立即關閉題目視窗。
          showToast("✕ 答錯了，下次到這裡會有新題目！"); // 顯示答錯回饋並提醒下次會出現替換題目。
        } // 結束答案判斷。
      }); // 結束答案按鈕事件。
      choices.appendChild(button); // 將答案按鈕放入答案容器。
    }); // 結束答案按鈕建立迴圈。
    const info = document.createElement("p"); // 建立地點介紹文字。
    info.className = "location-info"; // 設定地點介紹樣式。
    info.textContent = item.info; // 填入目前題目位置的介紹。
    quizPanel.append(heading, question, choices, result, info); // 將題目所有內容加入問答視窗。
    quizPanel.hidden = false; // 顯示問答視窗。
  }; // 結束開啟題目函式。
  const handleKeyDown = (event) => { // 將方向鍵與 WASD 轉換成相對鏡頭的移動輸入。
    if (event.target instanceof HTMLInputElement) return; // 玩家正在輸入文字時不攔截鍵盤事件。
    const key = event.key.toLowerCase(); // 將按鍵名稱轉成小寫以統一判斷。
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) event.preventDefault(); // 避免方向鍵捲動網頁。
    if (key === "arrowup" || key === "w") moveVector.y = 1; // 設定向前移動。
    if (key === "arrowdown" || key === "s") moveVector.y = -1; // 設定向後移動。
    if (key === "arrowleft" || key === "a") moveVector.x = -1; // 設定向左移動。
    if (key === "arrowright" || key === "d") moveVector.x = 1; // 設定向右移動。
  }; // 結束鍵盤按下事件。
  const handleKeyUp = (event) => { // 在按鍵放開時停止對應方向的移動。
    const key = event.key.toLowerCase(); // 將按鍵名稱轉成小寫以統一判斷。
    if (["arrowup", "w", "arrowdown", "s"].includes(key)) moveVector.y = 0; // 放開前進或後退鍵時重設縱向移動。
    if (["arrowleft", "a", "arrowright", "d"].includes(key)) moveVector.x = 0; // 放開左右鍵時重設橫向移動。
  }; // 結束鍵盤放開事件。
  const handlePointerDown = (event) => { // 依滑鼠按下的位置決定是否拖曳鏡頭或點地移動。
    if (event.button !== 0 || event.target.closest("#game-ui")) return; // 僅處理非介面上的滑鼠左鍵。
    park.beginPointer(event.clientX, event.clientY); // 開始記錄鏡頭拖曳起始位置。
    if (event.detail > 1) return; // 忽略雙擊造成的第二次目的地設定。
  }; // 結束滑鼠按下事件。
  const handlePointerMove = (event) => { // 更新鏡頭俯角與拖曳旋轉。
    if (event.target.closest("#game-ui")) return; // 滑鼠位於介面上時不改變鏡頭角度。
    park.movePointer(event.clientX, event.clientY, event.buttons === 1); // 傳送滑鼠位置與左鍵狀態給場景。
  }; // 結束滑鼠移動事件。
  const handleWheel = (event) => { // 使用滾輪調整透視攝影機縮放。
    if (event.target.closest("#game-ui")) return; // 滾動介面內容時不縮放 3D 場景。
    event.preventDefault(); // 阻止頁面本身滾動。
    park.zoom(event.deltaY); // 將滾輪變化傳送給 Three.js 場景。
  }; // 結束滾輪事件。
  p.draw = () => { // p5.js 主迴圈每一格更新遊戲。
    const delta = Math.min(p.deltaTime / 1000, 0.05); // 限制單格時間避免切換分頁後角色瞬移。
    const cameraForward = park.getCameraForward(); // 取得鏡頭在地面上的前進方向。
    const cameraRight = new THREE.Vector2(-cameraForward.y, cameraForward.x); // 根據鏡頭前方計算水平移動方向。
    const direction = cameraRight.multiplyScalar(moveVector.x).add(cameraForward.multiplyScalar(moveVector.y)); // 將鍵盤輸入合成成相對鏡頭的移動向量。
    if (direction.lengthSq() > 0) park.movePlayer(direction.normalize(), delta); // 以斜視角方向移動玩家。
    park.update(delta); // 更新行人、自行車、玩家與平滑鏡頭。
    if (window.MP && window.MP.joined) window.MP.move(park.player.root.position.x, park.player.root.position.z, park.player.root.rotation.y); // 由 MP.move 自動節流並同步玩家位置與面向。
    p.clear(); // 清除介面畫布並保留透明背景。
    drawPointLabels(); // 根據 3D 投影位置繪製可點擊的集點標籤。
    drawRemoteLabels(); // 將其他玩家暱稱投影到場景角色上方。
    if (Date.now() > Number(toast.dataset.until || 0)) toast.hidden = true; // 時間到後隱藏操作提示。
  }; // 結束 p5 主迴圈。
  const drawPointLabels = () => { // 更新每個 3D 集點上方的白色膠囊按鈕位置。
    const labelRoot = document.querySelector("#stamp-labels"); // 取得標籤容器。
    questions.forEach((item, index) => { // 逐一更新六個題目標籤。
      let button = labelRoot.querySelector(`[data-point="${index}"]`); // 尋找目前位置的標籤按鈕。
      if (!button) { // 首次繪製時建立按鈕。
        button = document.createElement("button"); // 建立白色膠囊標籤。
        button.className = "point-label"; // 設定標籤外觀樣式。
        button.dataset.point = String(index); // 記錄標籤對應的題目編號。
        button.addEventListener("click", () => { // 點選標籤後自動前往題目位置。
          if (!park.answered[index]) park.navigateTo(park.stampPositions[index], index); // 僅讓尚未答對的題目觸發自動導航。
        }); // 結束標籤點選事件。
        labelRoot.appendChild(button); // 將標籤放入標籤容器。
      } // 結束首次建立檢查。
      const point = park.projectPoint(park.stampPositions[index].x, 1.2, park.stampPositions[index].z); // 將標籤的 3D 座標投影到畫面。
      button.textContent = `${index + 1}・${item.title}${park.answered[index] ? " ✓" : ""}`; // 顯示題目編號、名稱與完成符號。
      button.style.left = `${point.x}px`; // 設定標籤的水平位置。
      button.style.top = `${point.y}px`; // 設定標籤的垂直位置。
      button.hidden = point.visible !== true; // 隱藏鏡頭看不到的標籤。
    }); // 結束五個標籤更新迴圈。
  }; // 結束標籤繪製函式。
  const drawRemoteLabels = () => { // 顯示其他線上玩家的暱稱標籤。
    const root = document.querySelector("#remote-labels"); // 取得多人暱稱標籤容器。
    const activeIds = new Set(park.remotePlayers.keys()); // 蒐集目前仍在線上的玩家識別碼。
    Array.from(root.children).forEach((label) => { if (!activeIds.has(label.dataset.playerId)) label.remove(); }); // 移除離線玩家的舊暱稱標籤。
    park.remotePlayers.forEach((remote, id) => { // 逐一更新線上玩家的標籤位置。
      let label = Array.from(root.children).find((item) => item.dataset.playerId === id); // 尋找對應玩家的現有標籤。
      if (!label) { label = document.createElement("span"); label.className = "remote-label"; label.dataset.playerId = id; root.appendChild(label); } // 為新玩家建立文字標籤。
      const position = park.projectPoint(remote.group.position.x, 2.15, remote.group.position.z); // 將玩家上方位置投影到畫面座標。
      label.textContent = remote.nickname; // 以純文字顯示玩家暱稱。
      label.style.left = `${position.x}px`; // 設定玩家暱稱標籤的水平位置。
      label.style.top = `${position.y}px`; // 設定玩家暱稱標籤的垂直位置。
      label.hidden = !position.visible; // 畫面外或鏡頭後方的標籤不顯示。
    }); // 結束線上玩家標籤更新迴圈。
  }; // 結束多人暱稱標籤更新函式。
  p.windowResized = () => { // 瀏覽器視窗尺寸改變時同步畫布尺寸。
    p.resizeCanvas(window.innerWidth, window.innerHeight); // 調整 p5 透明介面大小。
    if (park) park.resize(window.innerWidth, window.innerHeight); // 場景已建立時調整 Three.js 畫布與攝影機比例。
  }; // 結束視窗尺寸事件。
  p.remove = ((remove) => () => { // 清除 p5 實例前釋放場景資源。
    if (park) park.dispose(); // 釋放 WebGL 場景資源。
    return remove.call(p); // 呼叫 p5 原始的清除函式。
  })(p.remove); // 保存 p5 原始清除函式。
}; // 結束 p5 實例定義。
new p5(parkSketch); // 啟動 p5 實例並以其 draw 函式作為主迴圈。
