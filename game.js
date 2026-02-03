// Delivery Dash - core game logic

const distanceEl = document.getElementById("distanceValue");
const timeEl = document.getElementById("timeValue");
const speedSlider = document.getElementById("speedSlider");
const speedLabel = document.getElementById("speedLabel");
const confirmBtn = document.getElementById("confirmBtn");
const statusText = document.getElementById("statusText");
const scoreText = document.getElementById("scoreText");
const streakText = document.getElementById("streakText");
const driverSprite = document.getElementById("driverSprite");

const livesText = document.getElementById("livesText");

const difficultyEasyBtn = document.getElementById("difficultyEasy");
const difficultyNormalBtn = document.getElementById("difficultyNormal");
const difficultyHardBtn = document.getElementById("difficultyHard");

const resultModal = document.getElementById("resultModal");
const resultTitle = document.getElementById("resultTitle");
const resultMessage = document.getElementById("resultMessage");
const nextMissionBtn = document.getElementById("nextMissionBtn");

let currentDistance = 0;
let currentTimeHrs = 0;
let perfectSpeed = 0;
let score = 0;
let streak = 0;
let lives = 3;

// difficulty config
let currentDifficulty = "easy"; // easy | normal | hard

const difficultySettings = {
  easy: {
    margin: 0.08,
    label: "簡單",
  },
  normal: {
    margin: 0.05,
    label: "普通",
  },
  hard: {
    margin: 0.03,
    label: "困難",
  },
};

function updateLivesDisplay() {
  livesText.textContent = "❤".repeat(lives) || "✖";
}

function setDifficulty(level) {
  if (!difficultySettings[level]) return;
  currentDifficulty = level;

  // highlight button
  [difficultyEasyBtn, difficultyNormalBtn, difficultyHardBtn].forEach((btn) => {
    if (!btn) return;
    if (btn.dataset.difficulty === level) {
      btn.classList.add("chip-active");
    } else {
      btn.classList.remove("chip-active");
    }
  });

  generateMission();
}

// Generate a new mission with slightly varied but reasonable values
function generateMission() {
  // Distance between 4 km and 120 km
  const distanceOptions = [4, 6, 8, 10, 15, 20, 30, 40, 60, 80, 100, 120];
  currentDistance =
    distanceOptions[Math.floor(Math.random() * distanceOptions.length)];

  // Time between 0.25 and 3 hours, in 0.25 steps
  const timeSteps = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
  currentTimeHrs = timeSteps[Math.floor(Math.random() * timeSteps.length)];

  perfectSpeed = currentDistance / currentTimeHrs; // km/h

  // Set UI
  distanceEl.textContent = `${currentDistance.toFixed(0)} km`;
  timeEl.textContent = `${currentTimeHrs.toFixed(2)} h`;

  // Adjust slider range to feel good for this mission
  const minSpeed = Math.max(10, Math.floor(perfectSpeed * 0.4));
  const maxSpeed = Math.min(200, Math.ceil(perfectSpeed * 1.8));
  speedSlider.min = String(minSpeed);
  speedSlider.max = String(maxSpeed);

  // Initial value should NOT be the correct answer
  let defaultSpeed = Math.round((minSpeed + maxSpeed) / 2);
  const roundedPerfect = Math.round(perfectSpeed);
  if (defaultSpeed === roundedPerfect) {
    defaultSpeed = minSpeed !== roundedPerfect ? minSpeed : maxSpeed;
  }
  speedSlider.value = String(defaultSpeed);

  updateSpeedLabel();
  clearSpriteState();

  statusText.textContent = "拖曳滑桿，選擇合適速度準時送達。";
  statusText.className = "value";
  confirmBtn.disabled = false;
  confirmBtn.textContent = "開始送餐";
}

function updateSpeedLabel() {
  const speed = Number(speedSlider.value);
  speedLabel.textContent = `${speed} km/h`;
}

function clearSpriteState() {
  driverSprite.classList.remove("anim-crash", "anim-success", "anim-cold");
  driverSprite.style.opacity = "1";
  driverSprite.style.transform = "translateX(0)";
}

function evaluateDelivery() {
  const chosenSpeed = Number(speedSlider.value);
  const margin = difficultySettings[currentDifficulty].margin;

  const lowerBound = perfectSpeed * (1 - margin);
  const upperBound = perfectSpeed * (1 + margin);

  const isPerfect = chosenSpeed >= lowerBound && chosenSpeed <= upperBound;
  const isTooFast = chosenSpeed > upperBound;

  confirmBtn.disabled = true;

  let outcomeText = "";
  let detailText = "";

  const precisePerfect = perfectSpeed.toFixed(1);
  const diff = chosenSpeed - perfectSpeed;
  const diffAbs = Math.abs(diff).toFixed(1);

  if (isPerfect) {
    // Success
    score += 100;
    streak += 1;
    outcomeText = "準時抵達！";
    detailText = `你選擇了 ${chosenSpeed.toFixed(
      1
    )} km/h，理想速度是 ${precisePerfect} km/h。\n\n外送員在霓虹街道間靈巧穿梭，熱騰騰的餐點剛好上桌。+100 分！`;

    statusText.textContent = "安全抵達！完美掌握時間。";
    statusText.className = "value status-safe";
    playSpriteAnimation("success");
  } else if (isTooFast) {
    // Crash
    const severity =
      diff > perfectSpeed * 0.5 ? "速度超過太多" : "有點太躁進了";
    score = Math.max(0, score - 60);
    streak = 0;
    lives = Math.max(0, lives - 1);
    outcomeText = "太快了！摔車！";
    detailText = `你設為 ${chosenSpeed.toFixed(
      1
    )} km/h，比理想速度 ${precisePerfect} km/h 快了 ${diffAbs} km/h。\n\n電單車在電車站旁打滑摔車，這單直接報銷。-60 分。（${severity}）`;

    statusText.textContent = "你在車陣中超速穿梭，結果失控摔車。";
    statusText.className = "value status-danger";
    playSpriteAnimation("crash");
  } else {
    // Too slow, food gets cold
    score = Math.max(0, score - 30);
    streak = 0;
    outcomeText = "太慢了，餐點涼掉！";
    detailText = `你選擇了 ${chosenSpeed.toFixed(
      1
    )} km/h，比理想速度 ${precisePerfect} km/h 慢了 ${diffAbs} km/h。\n\n等你送到時，霓虹燈比餐點還要熱情。-30 分。`;

    statusText.textContent = "你太保守，送到時客人說餐點都冷了。";
    statusText.className = "value status-cold";
    playSpriteAnimation("cold");
  }

  // Update score HUD
  scoreText.textContent = String(score);
  streakText.textContent = String(streak);
  updateLivesDisplay();

  if (lives <= 0) {
    outcomeText += "（遊戲結束）";
    detailText += "\n\n你的外送生命已用完，可以換個難度再挑戰一次！";
  }

  // Show modal after a short delay to let animation play
  setTimeout(() => {
    resultTitle.textContent = outcomeText;
    resultMessage.textContent = detailText;
    resultModal.classList.remove("hidden");
  }, 600);
}

function playSpriteAnimation(type) {
  clearSpriteState();
  if (type === "success") {
    driverSprite.classList.add("anim-success");
  } else if (type === "crash") {
    driverSprite.classList.add("anim-crash");
  } else if (type === "cold") {
    driverSprite.classList.add("anim-cold");
  }
}

// Event wiring
speedSlider.addEventListener("input", updateSpeedLabel);

confirmBtn.addEventListener("click", () => {
  evaluateDelivery();
});

nextMissionBtn.addEventListener("click", () => {
  resultModal.classList.add("hidden");
  if (lives <= 0) {
    // reset game
    score = 0;
    streak = 0;
    lives = 3;
    scoreText.textContent = "0";
    streakText.textContent = "0";
  }
  generateMission();
});

// difficulty buttons
if (difficultyEasyBtn) {
  difficultyEasyBtn.addEventListener("click", () => setDifficulty("easy"));
}
if (difficultyNormalBtn) {
  difficultyNormalBtn.addEventListener("click", () => setDifficulty("normal"));
}
if (difficultyHardBtn) {
  difficultyHardBtn.addEventListener("click", () => setDifficulty("hard"));
}

// Initialize
updateLivesDisplay();
setDifficulty("easy");

