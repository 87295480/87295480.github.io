// game.js
function initZombieGame(payload) {
    // 在 initZombieGame 开头（gameWrapper 创建前）
if (window._zombieGameRafId) {
    cancelAnimationFrame(window._zombieGameRafId);
    window._zombieGameRafId = null;
}
if (window._zombieGameRunning) {
    window._zombieGameRunning = false;
}
document.getElementById('zombieGameWrapper')?.remove();
// initZombieGame 开头
if (!window._zombieBgImg) {
    window._zombieBgImg = new Image();
    window._zombieBgImg.src = 'images/jsbg1.png';
}
const gameBgImg = window._zombieBgImg;
let gameBgReady = gameBgImg.complete && gameBgImg.naturalWidth > 0;
if (!gameBgReady) {
    const onLoad = () => {
        gameBgReady = true;
        if (gameData) gameData._staticRendered = false; // ✅ 加载完成后让暂停态重绘一次
    };
    gameBgImg.addEventListener('load', onLoad, { once: true });
}


// ✅ 炮台底座方形图
if (!window._cannonBaseImg) {
    window._cannonBaseImg = new Image();
    window._cannonBaseImg.src = 'images/dz.png';
}
const cannonBaseImg = window._cannonBaseImg;
let cannonBaseReady = cannonBaseImg.complete && cannonBaseImg.naturalWidth > 0;
if (!cannonBaseReady) {
    cannonBaseImg.addEventListener('load', () => {
        cannonBaseReady = true;
        if (gameData) gameData._staticRendered = false;
    }, { once: true });
}


// ✅ 防护墙图
if (!window._zombieWallImg) {
    window._zombieWallImg = new Image();
    window._zombieWallImg.src = 'images/dzbg.png';
}
const wallImg = window._zombieWallImg;
let wallReady = wallImg.complete && wallImg.naturalWidth > 0;
if (!wallReady) {
    wallImg.addEventListener('load', () => {
        wallReady = true;
        if (gameData) gameData._staticRendered = false;
    }, { once: true });
}




let gameExam = payload.exam;
// ✅ 强制使用 App.exams 里的同一引用，保证游戏内答题与测试进度、倒计时回调完全同步
if (window.App?.exams) {
    for (const catId in window.App.exams) {
        const found = (window.App.exams[catId] || []).find(e => e.id === gameExam.id);
        if (found) { gameExam = found; break; }
    }
}
    const gameCategoryId = payload.categoryId;
    const gameQuestions = payload.questions;
    

    // ==================== 1. 动态生成游戏 DOM 结构 ====================
    const gameWrapper = document.createElement('div');
    gameWrapper.id = 'zombieGameWrapper';
    gameWrapper.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:9999;background:#F0F4EE;'
    + 'opacity:0;transition:opacity 0.4s ease;';  // ✅ 初始透明
    gameWrapper.innerHTML = `

    <canvas id="gameCanvas" style="position:absolute;top:0;left:0;width:100%;height:100%;"></canvas>
    <div class="ui-layer" style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:10;">
        <div class="top-info" style="position:absolute;top:18px;width:100%;text-align:center;color:#556B5A;font-weight:bold;font-size:16px;letter-spacing:2px;z-index:10;pointer-events:none;text-shadow:1px 1px 0 #fff;"> </div>
      <!-- ✅ 学习进度条（替代原来的等级进度） -->
<div class="exp-area" style="position:absolute;top:26px;left:50%;transform:translateX(-50%);width:70%;max-width:400px;z-index:11;display:flex;flex-direction:column;align-items:center;">
    <div class="exp-bar-bg" style="width:100%;height:12px;background:rgba(0,0,0,0.41);border-radius:2px;overflow:hidden;border0:2px solid #E3EFE9;">
        <div class="exp-bar-fill" id="waveProgressFill" style="height:100%;width:0%;background:linear-gradient(90deg,#FDD835,#ff9800);border-radius:2px;transition:width 0.2s;"></div>
    </div>
    <div class="exp-text" id="waveProgressText" style="padding: 4px 10px;background0:rgba(0,0,0,0.41);font-size:10px;font-weight:bold;color:#fff;border-radius:4px;margin-top:-15px;">⭐ 0 / 0</div>
</div>
        
<!-- ✅ 底部炮台区域 -->
<div style="position:absolute;bottom:20px;left:50%;transform:translateX(-50%);width:67%;max-width:400px;z-index:1;display:flex;align-items:center;justify-content:space-between;">
    
    <!-- ✅ 左侧：好运卡 -->
    <div id="gameLotteryTicket" style="display:flex;align-items:center;font-size:10px;color:#fff;font-weight:bold;pointer-events:none;">
        🃏<span id="gameTicketValue" style="margin:0 4px;">0</span>
    </div>

    <!-- ✅ 中间：墙血条（仅文字） -->
    <div style="flex:1;height:11px;display:flex;align-items:center;justify-content:center;position:relative;">
        <div id="wallText" style="font-size:10px;color:#fff;font-weight:bold;white-space:nowrap;">🌿 500 / 500</div>
    </div>


    <!-- ✅ 右侧：星星分数 -->
    <div id="gameTotalScore" style="display:flex;align-items:center;font-size:10px;color:#fff;font-weight:bold;pointer-events:none;">
        ⭐ <span id="gameScoreValue" style="margin:0 4px;">0</span>
    </div>

</div>
        
        <div id="btnPauseGame" style="position:absolute;top:21px;left:10px;z-index:20;width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,0.41);display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
        <rect x="6" y="4" width="4" height="16" rx="1"></rect>
        <rect x="14" y="4" width="4" height="16" rx="1"></rect>
    </svg>
</div>

<!-- 技能等级入口（原退出按钮位置不变） -->
<div id="btnSkillPanel" style="position:absolute;top:21px;right:10px;z-index:20;width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,0.41);display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 2l2.4 5.3 5.6.6-4.2 3.9 1.2 5.6L12 14.7 7 17.4l1.2-5.6L4 7.9l5.6-.6z"></path>
    </svg>
</div>
<!-- 技能等级下拉面板 -->
<div id="skillDropdown" style="position:absolute;top:50px;right:10px;z-index:21;min-width:180px;background:rgba(20,25,22,0.92);border:1px solid rgba(255,255,255,0.15);border-radius:10px;padding:10px 12px;color:#fff;font-size:12px;line-height:1.7;display:none;box-shadow:0 4px 16px rgba(0,0,0,0.4);pointer-events:auto;">
    <div style="font-weight:bold;margin-bottom:6px;color:#ffd166;">⚔️ 当前技能等级</div>
    <div id="skillListContent"></div>
</div>

    
<!-- ✅ 暂停菜单（初始化常驻显示） -->
<div class="modal-overlay show" id="pauseMenuModal">
    <div class="modal-box pause-menu-box">
        <div class="pause-menu-head">
            <h3>—— 游戏暂停 ——</h3>
</div>
        <div class="pause-menu-btns">

            <div style="margin:0 auto 12px;display:flex;align-items:center;    justify-content: space-between;
">
                <input id="bossNameInput" type="text" maxlength="12"
                    style="padding: 12px 16px;box-shadow: 0 2px 6px rgba(60, 90, 70, 0.12);border: 1px solid #E3EFE9;border-radius:6px;font-size:14px;width:160px;outline:none;"
                    placeholder="输入 BOSS 名字">
                <button class="mbtn pause-btn" id="btnSaveBossName"
                    style="margin-left: 5px;font-size:14px;">💾 保存</button>
            </div>


            <button class="mbtn pause-btn" id="btnPauseMusic">🎵 关闭音乐</button>
            <button class="mbtn pause-btn" id="btnPauseSfx">🔊 关闭音效</button>
            <button class="mbtn pause-btn" id="btnQuitGame">🔴 退出游戏</button>

            <button class="mbtn danger pause-btn" id="btnPauseRestart">🔄 重新开始</button>
            <button class="mbtn pause-btn" id="btnPauseResume" style="background: #10b981;color:#fff;">▶ 回到游戏</button>
        </div>




<div style="margin-top:20px;font-size:11px;color:#777777;line-height:1.5;text-align:center;">
抵制不良游戏，拒绝盗版游戏。<br>
注意自我保护，谨防受骗上当。<br>
适度游戏益脑，沉迷游戏伤身。<br>
合理安排时间，享受健康生活。
</div>

    </div>
</div>
    
    
<div class="modal-overlay" id="quizModal" style="z-index:9999;">
    <div class="modal-box" style="position: relative;"> <!-- ✅ 加相对定位 -->
        <h3 style="font-size:14px;font-weight: 500;color: #9096A5;margin-bottom:10px;">答对升级｜答错降级</h3>
        <div class="quiz-subtitle" id="quizSubtitle" style="color: #9096A5;font-size: 12px;margin-bottom:10px;display:none;"></div>
        <div class="quiz-question" id="quizQuestion"></div>
        <div id="quizOptionsContainer"></div>
        <div class="quiz-feedback" id="quizFeedback"></div>
    </div>
</div>
    <div class="modal-overlay" id="gameoverModal"><div class="modal-box" style="border-color:#E0B0B0;"><h3 style="display:flex;align-items:center;justify-content:center;margin-bottom:16px;font-size: 16px;color:#B26B6B;">💀 防线失守</h3><p style="color:#556B5A;margin-bottom:16px;font-size: 12px;">僵尸突破了防线！</p><div class="btn-line"><button class="mbtn" id="btnRestartLose">重新开始</button></div></div></div>
<div class="modal-overlay" id="victoryModal">
    <div class="victory-box" style="background: #FFFDF9;">
        <h2>学习完成</h2>
        <div class="victory-stats" id="victoryStats"></div>
        <div class="btn-line">
            <button class="mbtn" id="btnShowWrong">查看错题</button>
            <button class="mbtn" id="btnRestartWin" style="margin-left: 10px;">返回主页</button>
        </div>
    </div>
</div>
<div class="modal-overlay" id="wrongModal">
    <div class="modal-box" style="position: relative;">
        <!-- 头部：标题 + 右上角关闭按钮 -->
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
            <h3 style="margin: 0;">❌ 错题回顾</h3>
            <button id="btnCloseWrong" class="modal-close-btn" aria-label="关闭">×</button>
        </div>

        <div id="wrongList"></div>
    </div>
</div>
    `;
    document.body.appendChild(gameWrapper);

requestAnimationFrame(() => {
    gameWrapper.style.opacity = '1';  // ✅ 下一帧淡入
});
    // ==================== 2. 注入样式（统一控制弹窗层级和游戏 UI） ====================
    const modalStyle = document.createElement('style');
    modalStyle.textContent = `
        .modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(40,50,45,0.75); z-index: 9999; display: none; justify-content: center; align-items: center; pointer-events: auto; }
        .modal-overlay.show { display: flex; }
        .modal-box { background: #FFFDF9; border-radius: 24px; padding: 22px 18px; width: 92%; max-width: 420px; box-shadow: 0 12px 30px rgba(0,0,0,0.3); border: 4px solid #E3EFE9; position: relative; z-index: 10000000; pointer-events: auto; max-height: 85vh; overflow-y: auto; }
        .modal-box h3 { color: #556B5A; font-size: 14px; font-weight: bold; }
        
        
        /* ===== ✅ 暂停菜单专属美化（竖排按钮用 margin 间距，兼容旧环境，不使用 gap） ===== */
        .pause-menu-box {
            background: linear-gradient(160deg, #FFFDF9 0%, #F4F9F5 100%);
            border: 3px solid #D8E8DE;
            border-radius: 22px;
            padding: 26px 22px 22px;
            width: 86%;
max-width: 320px;
            box-shadow: 0 16px 40px rgba(40, 60, 50, 0.35);
            text-align: center;
        }
        .pause-menu-head { margin-bottom: 20px; }
        .pause-menu-head h3 {
            color: #3E5546;
            font-size: 18px;
            font-weight: bold;
            letter-spacing: 2px;
            margin: 0 0 6px;
        }

        .pause-menu-btns { width: 100%; }
        .pause-btn {
            display: block;
            width: 100%;
box-sizing: border-box;
            margin-right: 0;
            margin-bottom: 12px;
            padding: 12px 16px;
            border-radius: 12px;
            font-size: 15px;
            text-align: center;
            background: #F0F6F1;
            border: 2px solid #DCE9E0;
            color: #3E5546;
            box-shadow: 0 2px 6px rgba(60, 90, 70, 0.12);
        }
        .pause-btn:last-child { margin-bottom: 0; }
        .pause-btn:hover {
            background: #E3EFE8;
            border-color: #B8D2C1;
            box-shadow: 0 4px 10px rgba(60, 90, 70, 0.18);
        }
        .pause-btn:active { background: #D6E6DB; }



        
        /* 头部打叉关闭按钮 */
.modal-close-btn {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #FFFDF9;
    border: 1px solid #E3EFE9;
    border-radius: 8px;
    color: #8A9A8E;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.2s, border-color 0.2s, color 0.2s;
    padding: 0;
}
.modal-close-btn:hover {
    background: #F5F8F6;
    border-color: #C9DDD2;
    color: #556B5A;
}
.modal-close-btn:active {
    background: #EAF1EC;
}
        .quiz-question { color: #3A4A3A; font-size: 15px; margin-bottom: 16px; line-height: 1.5; font-weight: normal; text-align: left; }
        .quiz-option { display: block; width: 100%; padding: 12px; margin-bottom: 10px; background: #F0F4EE; border: 2px solid #E3EFE9; border-radius: 8px; color: #3A4A3A; font-size: 14px; font-weight: bold; cursor: pointer; transition: all 0.15s; font-family: inherit; text-align: left; box-sizing: border-box; }
        .quiz-option:hover, .quiz-option:active { background: #D6E4ED; border-color: #89A9BE; }
        .quiz-option:disabled { opacity: 0.7; cursor: not-allowed; }
        .quiz-feedback { font-size: 13px; margin-top: 18px; min-height: 20px; font-weight: bold; text-align: center; }
        .quiz-feedback.correct { color: #6B9E8F; }
        .quiz-feedback.wrong { color: #B26B6B; }
        .mbtn {
    background: #FFFDF9;
    border: 1px solid #E3EFE9;
    border-radius: 8px;
    
    padding: 10px 18px;
    color: #556B5A;
    font-weight: bold;
    font-size: 14px;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.2s, border-color 0.2s;
}
.mbtn:hover {
    background: #F5F8F6;
    border-color: #C9DDD2;
}
.mbtn:active {
    background: #EAF1EC;
}



.btn-line {
    display: flex;
    justify-content: center;
    margin-top: 10px;
    flex-wrap: wrap;
}

.q-item {
    text-align: left;
    background: #F0F4EE;
    border: 2px solid #E3EFE9;
    border-radius: 12px;
    padding: 10px 12px;
    margin-bottom: 10px;
    font-size: 13px;
    color: #3A4A3A;
}
        .victory-box {
    background: #FFFDF9;
    border-radius: 24px;
    padding: 26px 20px;
    width: 92%;
    max-width: 420px;
    box-shadow: 0 12px 30px rgba(0,0,0,0.3);
    border: 4px solid #E3EFE9;
    text-align: center;
    position: relative;
    z-index: 10000000;
    pointer-events: auto;
    max-height: 88vh;
    overflow-y: auto;
}
.victory-box h2 {
    color: #556B5A;
    margin-bottom: 10px;
    font-size: 22px;
}
.victory-stats {
    color: #3A4A3A;
    font-size: 14px;
    line-height: 1.9;
    margin-bottom: 14px;
    text-align: left;
    background: #F0F4EE;
    border-radius: 8px;
    padding: 12px 16px;
}
.victory-stats b {
    color: #556B5A;
}

    `;
        modalStyle.id = 'zombieGameModalStyle';
    document.getElementById('zombieGameModalStyle')?.remove();
    document.head.appendChild(modalStyle);


    // ==================== 3. DOM 引用 ====================
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    const waveProgressFill = document.getElementById('waveProgressFill');
const waveProgressText = document.getElementById('waveProgressText');
    const wallText = document.getElementById('wallText');
    const quizModal = document.getElementById('quizModal');
    const gameoverModal = document.getElementById('gameoverModal');
    const victoryModal = document.getElementById('victoryModal');
    const wrongModal = document.getElementById('wrongModal');
    const quizQuestion = document.getElementById('quizQuestion');
    
    const quizOptionsContainer = document.getElementById('quizOptionsContainer');
    const quizFeedback = document.getElementById('quizFeedback');
    const victoryStats = document.getElementById('victoryStats');
    const wrongList = document.getElementById('wrongList');
    const gameTicketValue = document.getElementById('gameTicketValue');
const gameScoreValue = document.getElementById('gameScoreValue');

    let currentCorrectText = ''; // ✅ 当前题目的正确答案文本
let currentCorrectIsSpecial = false; // ✅ 是否是图片或音频

// ✅ 音效总开关（默认开）
if (window._sfxEnabled === undefined) window._sfxEnabled = true;

    // ==================== 6. 全局状态 ====================
    let LANE_LEFT = 0, LANE_RIGHT = 0, LANE_TOP = 0, LANE_BOTTOM = 0;
    let LANE_HEIGHT = 0, LANE_WIDTH = 0;

    let gameData = {
    skillKillCount: 1,      // 射击固定秒怪 1 个（不再变）
        cannonLevel: 1,         // ✅ 炮轰等级 1~10
    cannonKillCount: 3,     // ✅ 炮轰秒怪数量（由 cannonLevel 经 CANNON_KILLS 表派生）

    wave: 1,
    maxWave: payload.maxWave || gameQuestions.length,
    wallHp: 500, wallMaxHp: 500,
    gameOver: false,
    gameWon: false,
    quizActive: false,
    paused: false,
    lastQuizTime: 0, nextQuizTime: 7000,
    // ✅ 本波是否已出过 BOSS、当前波次编号
    bossSpawnedThisWave: false,
    bossWaveId: 0,
    _pendingTimeouts: [],
    _victoryPending: false,
    skillLockUntil: 0,   // ✅ 技能释放后锁定期时间戳
    quizAnswered: 0,
    cannonCdTimer: 0, cannonCdMax: 240, cannonCdFreeze: false,
    cannonBulletTimer: 0, cannonBulletMax: 22, // ✅ 射击发射间隔初始20帧(1级)
    // ✅ 闪电技能初始化（10级等级表，1级=1道雷、每道秒怪1）
    lightningLevel: 1,
    lightningCount: 1,
    lightningPerKill: 1,

    // ✅ 镭射技能初始化
    waveDuration: 1,
    waveFixedSpeed: 4,
    wrongAnswers: [],
    quizStats: { total: 0, correct: 0, wrong: 0 },
    waveReleaseUntil: 0, // 镭射放能模式截止时间戳，0=不在镭射模式
waveFireTimer: 0,    // 镭射发射帧计时
shockwaveLevel: 1,        // ✅ 光波等级 1~4
};


    let cannon = { x: 0, y: 0, angle: -Math.PI / 2 };
    const ZOMBIE_COUNT = 30;
        let zombies = [];
    const _drawNormal = [];
    const _drawBoss = [];

    let effects = [];
    let SHOOT_MIN_Y = 0; // 屏幕下方 85% 的上边界


// ✅ 僵尸命中音效（2 个随机，代替原来的 ）
const zombieAudios = [
    new Audio('audio/other/xg01.mp3'),
    new Audio('audio/other/xg02.mp3'),
    new Audio('audio/other/xg03.mp3')
];
zombieAudios.forEach(a => { a.preload = 'auto'; a.volume = 0.15; });

// ✅ 僵尸死亡音效
const deadAudio = new Audio('audio/other/dead.mp3');
deadAudio.preload = 'auto';
deadAudio.volume = 0.6;

// ✅ 随机播放一个僵尸命中音效
function playZombieHitSound() {
    if (window._sfxEnabled === false) return;
    const a = zombieAudios[Math.floor(Math.random() * zombieAudios.length)];
    try {
        a.currentTime = 0;
        a.play().catch(() => {});
    } catch (e) {}
}

// ✅ 播放僵尸死亡音效
function playDeadSound() {
    if (window._sfxEnabled === false) return;
    try {
        deadAudio.currentTime = 0;
        deadAudio.play().catch(() => {});
    } catch (e) {}
}

// ==================== 暂停菜单按钮 ====================
    // ========= BOSS 名字：localStorage 持久化 =========
    window._zombieBossName = localStorage.getItem('zombieBossName') || 'BOSS';

    const bossNameInput = document.getElementById('bossNameInput');
    if (bossNameInput) {
        bossNameInput.value = window._zombieBossName;

        document.getElementById('btnSaveBossName').addEventListener('click', () => {
            const v = bossNameInput.value.trim();
            if (v) {
                window._zombieBossName = v;
                localStorage.setItem('zombieBossName', v);
            } else {
                bossNameInput.value = window._zombieBossName; // 空值回弹
            }
        });
    }




document.getElementById('btnPauseResume').addEventListener('click', () => {
    closePauseMenuAndResume();
});

document.getElementById('btnPauseRestart').addEventListener('click', () => {
    document.getElementById('pauseMenuModal').classList.remove('show');
    gameData.paused = false;
    resetGame();
});

document.getElementById('btnPauseMusic').addEventListener('click', () => {
    if (window.setBGM) window.setBGM(!bgmPlaying);   // 切换音乐
    syncPauseMenuButtons();
});

document.getElementById('btnPauseSfx').addEventListener('click', () => {
    window._sfxEnabled = !window._sfxEnabled;        // 切换音效
    if (window._sfxEnabled) {
    if (bzAudio) { bzAudio.volume = 0.3; bzAudio.currentTime = 0; }
    if (sdAudio) { sdAudio.volume = 0.3; sdAudio.currentTime = 0; }
    zombieAudios.forEach(a => { 
    a.volume = 0.1 + Math.random() * 0.25; 
    a.currentTime = 0; 
    prewarmAudio(a); 
});

    deadAudio.volume = 0.4; deadAudio.currentTime = 0; prewarmAudio(deadAudio);
    ensureAudio();
    prewarmAudio(bzAudio);
    prewarmAudio(sdAudio);
} else {
    if (bzAudio) bzAudio.pause();
    if (sdAudio) sdAudio.pause();
    zombieAudios.forEach(a => a.pause());
    deadAudio.pause();
}
    syncPauseMenuButtons();
});

// ✅ 同步按钮文字（根据当前开关状态显示"关闭/开启"）
function syncPauseMenuButtons() {
    const musicBtn = document.getElementById('btnPauseMusic');
    const sfxBtn = document.getElementById('btnPauseSfx');
    if (musicBtn) musicBtn.innerText = bgmPlaying ? '🎵 关闭音乐' : '🎵 开启音乐';
    if (sfxBtn) sfxBtn.innerText = (window._sfxEnabled !== false) ? '🔊 关闭音效' : '🔇 开启音效';
}



// ==================== 透视投影（45°俯视，公路由远及近） ====================
// 世界坐标: x ∈ [0,1] 横向比例, y ∈ [0,1] 纵向深度 (0=最远, 1=最前)
// 屏幕投影: 远端窄(y小), 近端宽(y大), 且远端僵尸更小
const PERSPECTIVE = {
    // 公路在屏幕上的可见范围（上边=远端地平线, 下边=近端）
    roadTopY: 0,        // 远端 y（render 时用 LANE_TOP 覆盖）
    roadBottomY: 0,     // 近端 y
    topHalfWidth: 0.18, // 远端半宽占屏幕比例
    bottomHalfWidth: 0.5, // 近端半宽占屏幕比例
    // 缩放: 远端 0.35 倍, 近端 1.0 倍
    minScale: 0.55,
    maxScale: 1.0,
    // 透视强度: 越大远处越"挤"在中间
    perspectivePower: 1.6
};

function worldToScreen(wx, wy) {
    const t = wy;
    const tClamp = Math.max(0, t); // ✅ 用于 pow 的 clamp
    const screenY = PERSPECTIVE.roadTopY + (PERSPECTIVE.roadBottomY - PERSPECTIVE.roadTopY) * t;
    const halfW = (PERSPECTIVE.topHalfWidth +
        (PERSPECTIVE.bottomHalfWidth - PERSPECTIVE.topHalfWidth) *
        Math.pow(tClamp, PERSPECTIVE.perspectivePower)) * canvas.width;
    const centerX = canvas.width / 2;
    const screenX = centerX + (wx - 0.5) * 2 * halfW;
    const scale = PERSPECTIVE.minScale +
        (PERSPECTIVE.maxScale - PERSPECTIVE.minScale) * Math.pow(tClamp, 0.8);
    // 负 wy 时让 scale 更小一点（可选）
    const finalScale = t < 0 ? scale * Math.max(0.3, 1 + t) : scale;
    return { x: screenX, y: screenY, scale: finalScale };
}

// ==================== 4. 数据初始化 ====================
    let quizBank = JSON.parse(JSON.stringify(gameQuestions));

App.playFastSound('booo');

// ✅ 打开暂停菜单（不直接切状态，由菜单按钮决定）
function openPauseMenu() {
    if (gameData.gameOver || gameData.gameWon) return;
    gameData.paused = true;
    document.getElementById('pauseMenuModal').classList.add('show');
    syncPauseMenuButtons();
}

function closePauseMenuAndResume() {
    gameData.paused = false;
    document.getElementById('pauseMenuModal').classList.remove('show');
    gameData.lastQuizTime = Date.now();
    const btn = document.getElementById('btnPauseGame');
    if (btn) btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>';

    // ✅ 用户点击后（用户手势）启动 BGM 和音效
    ensureAudio();
    if (bgmPlaying && bgmAudio.paused) bgmAudio.play().catch(() => {});
prewarmAudio(bzAudio);
prewarmAudio(sdAudio);
zombieAudios.forEach(prewarmAudio);
prewarmAudio(deadAudio);
}

document.getElementById('btnPauseGame').addEventListener('click', openPauseMenu);



// ========== 背景音乐模块 ==========
const bgmAudio = new Audio("audio/other/bgm.mp3");
bgmAudio.loop = true;
bgmAudio.volume = 0.25;

let bgmPlaying = true;   // ✅ 默认开启



// ✅ 默认开启：等用户第一次交互时自动播放（绕过浏览器自动播放限制）
function tryAutoStartBGM() {
    if (!bgmPlaying) return;
    if (!bgmAudio.paused) return;
    if (gameData && gameData.paused) return;   // ✅ 暂停时不自动启动
    bgmAudio.play().catch(() => {});
}
// 每次开局复用同一组监听，先清理上一局
if (window._zombieAutoBgmHandler) {
    document.removeEventListener('pointerdown', window._zombieAutoBgmHandler);
    document.removeEventListener('touchstart', window._zombieAutoBgmHandler);
    document.removeEventListener('keydown', window._zombieAutoBgmHandler);
}

window._zombieAutoBgmHandler = tryAutoStartBGM;

document.addEventListener('pointerdown', window._zombieAutoBgmHandler);
document.addEventListener('touchstart', window._zombieAutoBgmHandler, { passive: true });
document.addEventListener('keydown', window._zombieAutoBgmHandler);


function pauseBGM() {
    bgmAudio.pause();
}

function resumeBGM() {
    if(bgmPlaying) bgmAudio.play();
}

function destroyBGM() {
    bgmAudio.pause();
    bgmAudio.currentTime = 0;
    bgmPlaying = false;
}

function lowerBGMVolume() {
    bgmAudio.volume = 0.25;
}
function restoreBGMVolume() {
    bgmAudio.volume = 0.25;
}
function setBGM(playing) {
    if (playing) {
        bgmAudio.play().catch(() => {});
        bgmPlaying = true;
    } else {
        bgmAudio.pause();
        bgmPlaying = false;
    }
}
window.setBGM = setBGM;
window.bgmAudio = bgmAudio;
window.getBgmPlaying = () => bgmPlaying;


// =================================

    // ==================== 5. 音效（WebAudio 合成） ====================
// ==================== 自定义音效 ====================
const bzAudio = new Audio('audio/other/bz.mp3');   // 炮轰
const sdAudio = new Audio('audio/other/sd2.mp3');   // 闪电
bzAudio.preload = 'auto';
sdAudio.preload = 'auto';
bzAudio.volume = 0.3;
sdAudio.volume = 0.5;

// ✅ 静音预热：让浏览器提前解码，后续播放零延迟
function prewarmAudio(audio) {
    const oldVol = audio.volume > 0 ? audio.volume : 0.3;  // ✅ volume 为 0 时用默认 0.3，避免恢复成 0
    audio.volume = 0;
    audio.play().then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = oldVol;
    }).catch(() => {
        audio.volume = oldVol;
    });
}
prewarmAudio(bzAudio);
prewarmAudio(sdAudio);
zombieAudios.forEach(prewarmAudio);
prewarmAudio(deadAudio);



gameWrapper.addEventListener('click', function unlockAudio() {
    ensureAudio();
prewarmAudio(bzAudio);
prewarmAudio(sdAudio);
zombieAudios.forEach(prewarmAudio);
prewarmAudio(deadAudio);
    if (bgmPlaying && bgmAudio.paused) bgmAudio.play().catch(() => {});  // ✅ 顺带启动 BGM
    gameWrapper.removeEventListener('click', unlockAudio);
}, { once: true });

    function playBzSound() {
        if (window._sfxEnabled === false) return;
    try {
        bzAudio.currentTime = 0;
        bzAudio.play().catch(e => console.warn('bz 播放失败:', e));
    } catch(e) {}
}

function playSdSound() {
    if (window._sfxEnabled === false) return;
    try {
        sdAudio.currentTime = 0;
        sdAudio.play().catch(e => console.warn('sd 播放失败:', e));
    } catch(e) {}
}
    
    let audioCtx = null;
    function ensureAudio() {
        if (!audioCtx) {
            try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { audioCtx = null; }
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    }
    function playShootSound() {
    const ac = ensureAudio();
    if (!ac) return;
    // 可全局调整该音效基础音量，0~1
    const shootSndBaseVol = 0.03;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1880, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.08);
    gain.gain.setValueAtTime(shootSndBaseVol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.1);
}




    // ==================== 7. 尺寸 ====================
    function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // 公路可见区域：顶部留出 UI 空间，底部到炮台附近
    LANE_TOP = canvas.height * 0.12;
    LANE_BOTTOM = canvas.height - 128;
    if (LANE_BOTTOM <= LANE_TOP + 80) LANE_BOTTOM = LANE_TOP + 150;
    LANE_LEFT = 0;
    LANE_RIGHT = canvas.width;
    LANE_WIDTH = LANE_RIGHT - LANE_LEFT;
    LANE_HEIGHT = LANE_BOTTOM - LANE_TOP;

    // ✅ 同步透视参数
    PERSPECTIVE.roadTopY = LANE_TOP + 10;
    PERSPECTIVE.roadBottomY = LANE_BOTTOM;

    cannon.x = canvas.width / 2;
    cannon.y = canvas.height - 68;

                SHOOT_MIN_Y = canvas.height * 0.15; // ✅ 顶部 15% 不打
        if (gameData) gameData._staticRendered = false;

    }
        // 重复开局时先移除上一局的监听，避免旧 canvas/gameData 一直被引用
    if (window._zombieResizeHandler) {
        window.removeEventListener('resize', window._zombieResizeHandler);
    }
    window._zombieResizeHandler = resize;
    window.addEventListener('resize', window._zombieResizeHandler);

    resize();




    // ==================== 8. 僵尸类 ====================
    class Zombie {
    constructor(startWy) {
    this.wx = 0.08 + Math.random() * 0.84;
    this.wy = (startWy !== undefined) ? startWy : Math.random() * 0.15;
    this.r = 15 + Math.random() * 5;
    this.baseSpeed = 0.0015 + Math.random() * 0.0015;
    this.isDead = false;
    this.attackTimer = 0;
    this.sideTimer = 0;
    this.sideDir = 0;
    this.x = 0; this.y = 0; this.scale = 1;
    
    this.mouthOpen = 1;        // ✅ 默认张嘴
this.mouthTarget = 1;      // ✅ 目标也是张嘴
this.mouthTimer = 0;       // 距下次切换的帧数
this.mouthSpeed = 0.9 + Math.random() * 0.9;
    

    this.isBoss = false;
    this.hp = 1;
    this.maxHp = 1;
    
    
    this.spawnId = ++Zombie._nextId;   // ✅ 出生序号，越大越晚出
    this._syncScreen();   // ✅ 必须有
}
// Zombie 类里
knockback(pixels = 5) {
    if (this.isDead) return;
    const wyPerPx = 1 / (PERSPECTIVE.roadBottomY - PERSPECTIVE.roadTopY);
    this.wy = Math.max(-0.5, this.wy - pixels * wyPerPx); // ✅ 向远处退 5px
    this._syncScreen();
}
_syncScreen() {
    if (!canvas.width || !canvas.height) {
        this.x = 0; this.y = 0; this.scale = 1;
        return;
    }
    const p = worldToScreen(this.wx, this.wy);
    this.x = isFinite(p.x) ? p.x : canvas.width / 2;
    this.y = isFinite(p.y) ? p.y : PERSPECTIVE.roadTopY;
    this.scale = isFinite(p.scale) ? p.scale : 1;

    // ✅ 底部不越线（含 BOSS）
    const r = this.r * this.scale;
    const bottomY = this.y + r * 0.95;  // 底部（含投影）
    if (bottomY > LANE_BOTTOM) {
        this.y -= (bottomY - LANE_BOTTOM);
    }
}
        update() {
        if (this.isDead) return;
        const bottomLimitWy = 0.96; // 到达近端开始攻击

        if (this.wy >= bottomLimitWy) {
            this.wy = bottomLimitWy;
            this.attackTimer++;
            if (this.attackTimer >= 30) {
                this.attackTimer = 0;
                if (gameData.wallHp > 0) {
    gameData.wallHp--;
    updateWallUI();

    const attackPos = worldToScreen(this.wx, this.wy);
    cannonDamageBubbles.push({
        x: attackPos.x,
        y: attackPos.y - 30,
        life: 50
    });

    if (gameData.wallHp <= 0) {
        gameData.gameOver = true;
        gameoverModal.style.display = 'flex';
    }
}

            }
            // 近端左右晃动（世界坐标）
            if (this.sideTimer <= 0) {
                if (Math.random() < 0.03) {
                    this.sideTimer = 40 + Math.random() * 80;
                    this.sideDir = (Math.random() < 0.5 ? -1 : 1) * (0.001 + Math.random() * 0.002);
                }
            } else {
                this.sideTimer--;
                this.wx += this.sideDir;
                if (this.wx < 0.05) { this.wx = 0.05; this.sideDir = Math.abs(this.sideDir); }
                if (this.wx > 0.95) { this.wx = 0.95; this.sideDir = -Math.abs(this.sideDir); }
            }
            this._syncScreen();
            return;
        }

        this.wy += this.baseSpeed;
        if (this.wx < 0.05) this.wx = 0.05;
        if (this.wx > 0.95) this.wx = 0.95;

        // ===== 嘴部随机开合 =====
        if (this.mouthTimer <= 0) {
            this.mouthTarget = Math.random() < 0.9 ? 1 : 0;
            this.mouthTimer = 20 + Math.random() * 20;
        } else {
            this.mouthTimer--;
        }
        this.mouthOpen += (this.mouthTarget - this.mouthOpen) * this.mouthSpeed;
        this._syncScreen();
    }


draw() {
    if (this.isDead) return;
    const r = this.r * this.scale;
    const x = this.x, y = this.y;

    // ✅ BOSS 红色光晕
    if (this.isBoss) {
        const glowR = r * 1.3;
        const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, glowR);
        glow.addColorStop(0, 'rgba(255, 60, 60, 0)');
        glow.addColorStop(0.7, 'rgba(255, 60, 60, 0.25)');
        glow.addColorStop(1, 'rgba(255, 60, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();
    }



    // ===== 1. 地面投影 =====
    ctx.save();
    const shadowScale = 1.15;
    const shadowGrad = ctx.createRadialGradient(
        x, y + r * 0.95, 0,
        x, y + r * 0.95, r * shadowScale
    );
    shadowGrad.addColorStop(0,   'rgba(30, 35, 30, 0.4)');
    shadowGrad.addColorStop(0.6, 'rgba(30, 35, 30, 0.2)');
    shadowGrad.addColorStop(1,   'rgba(30, 35, 30, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.95, r * shadowScale, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ===== 2. 岩石身体（不规则多边形堆叠） =====
    // 用固定的伪随机种子（基于 wx）保证每帧形状稳定，不会闪烁
    const seed = this.wx * 1000;
    const rand = (i) => {
        const v = Math.sin(seed + i * 12.9898) * 43758.5453;
        return v - Math.floor(v);
    };

    // 2.1 底层大岩石（深色）
    ctx.fillStyle = '#4A4F4A';
    ctx.beginPath();
    const basePoints = 9;
    for (let i = 0; i < basePoints; i++) {
        const a = (i / basePoints) * Math.PI * 2 - Math.PI / 2;
        const rr = r * (0.88 + rand(i) * 0.18);
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr * 0.95;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // 2.2 中层岩石（主色）
    ctx.fillStyle = '#6B716B';
    ctx.beginPath();
    for (let i = 0; i < basePoints; i++) {
        const a = (i / basePoints) * Math.PI * 2 - Math.PI / 2 + 0.15;
        const rr = r * (0.72 + rand(i + 10) * 0.15);
        const px = x - r * 0.05 + Math.cos(a) * rr;
        const py = y - r * 0.05 + Math.sin(a) * rr * 0.92;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // 2.3 顶部高光岩石（亮色，偏左上）
    ctx.fillStyle = '#8A908A';
    ctx.beginPath();
    const hiPoints = 7;
    for (let i = 0; i < hiPoints; i++) {
        const a = (i / hiPoints) * Math.PI * 2 - Math.PI * 0.75;
        const rr = r * (0.42 + rand(i + 20) * 0.12);
        const px = x - r * 0.2 + Math.cos(a) * rr;
        const py = y - r * 0.2 + Math.sin(a) * rr * 0.85;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    if (r < 5) return; // 太小不画细节

    // ===== 3. 岩石裂纹（深色折线） =====
    ctx.strokeStyle = 'rgba(30, 32, 30, 0.7)';
    ctx.lineWidth = Math.max(1, r * 0.07);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 裂纹 1：从左上往右下
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r * 0.35);
    ctx.lineTo(x - r * 0.2, y - r * 0.1);
    ctx.lineTo(x - r * 0.05, y + r * 0.15);
    ctx.lineTo(x + r * 0.1, y + r * 0.25);
    ctx.stroke();

    // 裂纹 2：右侧短裂纹
    ctx.beginPath();
    ctx.moveTo(x + r * 0.45, y - r * 0.4);
    ctx.lineTo(x + r * 0.55, y - r * 0.1);
    ctx.lineTo(x + r * 0.4, y + r * 0.05);
    ctx.stroke();

    // 裂纹 3：底部横向裂纹
    ctx.beginPath();
    ctx.moveTo(x - r * 0.3, y + r * 0.6);
    ctx.lineTo(x + r * 0.1, y + r * 0.65);
    ctx.lineTo(x + r * 0.35, y + r * 0.5);
    ctx.stroke();

    // ===== 4. 苔藓斑块（绿色，点缀） =====
    ctx.fillStyle = 'rgba(90, 130, 75, 0.55)';
    // 左上苔藓
    ctx.beginPath();
    ctx.ellipse(x - r * 0.45, y - r * 0.55, r * 0.18, r * 0.1, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // 右下苔藓
    ctx.beginPath();
    ctx.ellipse(x + r * 0.4, y + r * 0.35, r * 0.15, r * 0.08, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // 小苔点
    ctx.fillStyle = 'rgba(100, 145, 85, 0.5)';
    for (let i = 0; i < 4; i++) {
        const mx = x + (rand(i + 30) - 0.5) * r * 1.2;
        const my = y + (rand(i + 40) - 0.5) * r * 1.1;
        ctx.beginPath();
        ctx.arc(mx, my, r * 0.04 + rand(i + 50) * r * 0.03, 0, Math.PI * 2);
        ctx.fill();
    }

    // ===== 5. 眼睛（深凹槽 + 发光橙瞳） =====
    // 左眼凹槽（岩石凹陷）
    ctx.fillStyle = '#2A2D2A';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.32, y - r * 0.22, r * 0.22, r * 0.16, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // 右眼凹槽
    ctx.beginPath();
    ctx.ellipse(x + r * 0.32, y - r * 0.22, r * 0.22, r * 0.16, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // 发光眼瞳（橙色，带光晕）
    const eyeGlow = ctx.createRadialGradient(
        x - r * 0.32, y - r * 0.22, 0,
        x - r * 0.32, y - r * 0.22, r * 0.14
    );
    eyeGlow.addColorStop(0,   'rgba(255, 200, 80, 1)');
    eyeGlow.addColorStop(0.5, 'rgba(255, 140, 30, 0.9)');
    eyeGlow.addColorStop(1,   'rgba(200, 60, 0, 0)');
    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.arc(x - r * 0.32, y - r * 0.22, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    const eyeGlow2 = ctx.createRadialGradient(
        x + r * 0.32, y - r * 0.22, 0,
        x + r * 0.32, y - r * 0.22, r * 0.14
    );
    eyeGlow2.addColorStop(0,   'rgba(255, 200, 80, 1)');
    eyeGlow2.addColorStop(0.5, 'rgba(255, 140, 30, 0.9)');
    eyeGlow2.addColorStop(1,   'rgba(200, 60, 0, 0)');
    ctx.fillStyle = eyeGlow2;
    ctx.beginPath();
    ctx.arc(x + r * 0.32, y - r * 0.22, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // 瞳孔（黑）
    ctx.fillStyle = '#1A0A00';
    ctx.beginPath();
    ctx.arc(x - r * 0.32, y - r * 0.22, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * 0.32, y - r * 0.22, r * 0.05, 0, Math.PI * 2);
    ctx.fill();

    // 高光点
    ctx.fillStyle = 'rgba(255, 255, 220, 0.9)';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.25, r * 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * 0.29, y - r * 0.25, r * 0.03, 0, Math.PI * 2);
    ctx.fill();

    // ===== 6. 嘴巴（岩石裂口，随 mouthOpen 开合） =====
    const open = this.mouthOpen;

    // 裂口上缘（岩石裂缝）
    const mouthTopY = y + r * 0.28 - open * r * 0.05;
    const mouthBottomY = y + r * 0.38 + open * r * 0.55;
    const mouthHalfW = r * 0.35 + open * r * 0.2;

    // 裂口内部（深黑，带一点暗红）
    ctx.fillStyle = '#120808';
    ctx.beginPath();
    ctx.moveTo(x - mouthHalfW, mouthTopY);
    // 上缘不规则（岩石锯齿）
    ctx.lineTo(x - mouthHalfW * 0.5, mouthTopY + r * 0.04);
    ctx.lineTo(x, mouthTopY - r * 0.02);
    ctx.lineTo(x + mouthHalfW * 0.5, mouthTopY + r * 0.04);
    ctx.lineTo(x + mouthHalfW, mouthTopY);
    // 下缘（弧形）
    ctx.quadraticCurveTo(x, mouthBottomY, x - mouthHalfW, mouthTopY);
    ctx.closePath();
    ctx.fill();



    // 嘴缘岩石尖牙（上下交错）
    if (open > 0.15) {
        ctx.fillStyle = '#9A9F9A';
        const teeth = 4;
        for (let i = 0; i < teeth; i++) {
            const tx = x - mouthHalfW * 0.7 + i * (mouthHalfW * 1.4 / (teeth - 1));
            // 上牙
            ctx.beginPath();
            ctx.moveTo(tx - r * 0.05, mouthTopY);
            ctx.lineTo(tx + r * 0.05, mouthTopY);
            ctx.lineTo(tx, mouthTopY + r * 0.12 * open);
            ctx.closePath();
            ctx.fill();
        }

    }

    // ===== 7. 嘴角碎石/苔藓 =====
    if (open > 0.3) {
        ctx.fillStyle = `rgba(100, 60, 40, ${0.35 * open})`;
        ctx.beginPath();
        ctx.ellipse(x + mouthHalfW * 0.85, y + r * 0.3, r * 0.08, r * 0.1, 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // ✅ BOSS 血条（在头顶）+ 名字居中
    if (this.isBoss) {
        const barW = r * 1.6;
        const barH = Math.max(4, r * 0.12);
        const barX = x - barW / 2;
        const barY = y - r * 1.25;

        // 底
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(barX, barY, barW, barH);

        // 血
        const hpPct = Math.max(0, this.hp / this.maxHp);
        ctx.fillStyle = hpPct > 0.5 ? '#E74C3C' : (hpPct > 0.25 ? '#F39C12' : '#C0392B');
        ctx.fillRect(barX, barY, barW * hpPct, barH);

        // 边框
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, barH);

        // BOSS 名字（血条上方，不加粗）
        ctx.save();
        ctx.font = `${Math.max(10, r * 0.2)}px Arial`;   // ← 去掉 bold
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const name = this.name || window._zombieBossName || 'BOSS';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#111';
        ctx.strokeText(name, x, barY - r * 0.2);        // ← 位置改到血条上方
        ctx.fillStyle = '#fff8e1';
        ctx.fillText(name, x, barY - r * 0.22);
        ctx.restore();

    }




}
}

    function initZombies() {
    zombies = [];
    for (let i = 0; i < ZOMBIE_COUNT; i++) {
        // 初始分布在远端 0 ~ 0.4 深度
        zombies.push(new Zombie(-0.2 - Math.random() * 0.6)); // -0.2 ~ 0.4
    }
}

function replenishZombies() {
    if (gameData.quizAnswered >= gameData.maxWave) return;

    // ✅ 新波次重置
    const isNewWave = gameData.quizAnswered !== gameData.bossWaveId;
    if (isNewWave) {
        gameData.bossWaveId = gameData.quizAnswered;
        gameData.bossSpawnedThisWave = false;
    }

    // ✅ 场上是否还有活着的 BOSS
    const hasAliveBoss = zombies.some(z => z.isBoss && !z.isDead);

        let alive = 0;
    for (let i = 0; i < zombies.length; i++) if (!zombies[i].isDead) alive++;

    const needSpawn = isNewWave
        ? Math.max(0, ZOMBIE_COUNT - alive) + 10
        : (alive < ZOMBIE_COUNT ? ZOMBIE_COUNT - alive : 0);

    if (needSpawn > 0) {
        for (let i = 0; i < needSpawn; i++) {
            const z = new Zombie();
            z.wy = -0.2 - Math.random() * 0.6;

            // ✅ 只有「本波没出过 BOSS」且「场上没有活 BOSS」时才判定
            if (!gameData.bossSpawnedThisWave && !hasAliveBoss && Math.random() < 0.1) {
                gameData.bossSpawnedThisWave = true;
                z.isBoss = true;
                z.r = (10 + Math.random() * 5) * 5;
                z.hp = 50;
                z.maxHp = 50;
                z.baseSpeed *= 0.5;
            }

            z._syncScreen();
            zombies.push(z);
        }
    }
        if (zombies.length > ZOMBIE_COUNT * 3) {
        let w = 0;
        for (let i = 0; i < zombies.length; i++) if (!zombies[i].isDead) zombies[w++] = zombies[i];
        zombies.length = w;
    }

}
    function resetGame() {
        gameData = {
    skillKillCount: 1,      // 射击固定秒怪 1 个（不再变）
        cannonLevel: 1,         // ✅ 炮轰等级 1~10
    cannonKillCount: 3,     // ✅ 炮轰秒怪数量（由 cannonLevel 经 CANNON_KILLS 表派生）

    wave: 1,
    maxWave: payload.maxWave || gameQuestions.length,
    wallHp: 500, wallMaxHp: 500,
    gameOver: false,
    gameWon: false,
    quizActive: false,
    paused: false,
    lastQuizTime: 0, nextQuizTime: 7000,
    // ✅ 本波是否已出过 BOSS、当前波次编号
    bossSpawnedThisWave: false,
    bossWaveId: 0,
    _pendingTimeouts: [],
    _victoryPending: false,
    skillLockUntil: 0,   // ✅ 技能释放后锁定期时间戳
    quizAnswered: 0,
    cannonCdTimer: 0, cannonCdMax: 240, cannonCdFreeze: false,
    cannonBulletTimer: 0, cannonBulletMax: 22, // ✅ 射击发射间隔初始20帧(1级)
    // ✅ 闪电技能初始化（10级等级表，1级=1道雷、每道秒1）
    lightningLevel: 1,
    lightningCount: 1,
    lightningPerKill: 1,

    // ✅ 镭射技能初始化
    waveDuration: 1,
    waveFixedSpeed: 4,
    wrongAnswers: [],
    quizStats: { total: 0, correct: 0, wrong: 0 },
    waveReleaseUntil: 0, // 镭射放能模式截止时间戳，0=不在镭射模式
waveFireTimer: 0,    // 镭射发射帧计时
shockwaveLevel: 1,        // ✅ 光波等级 1~4
};
        applyLightningLevel();
        applyCannonLevel();

        gameoverModal.style.display = 'none';
        victoryModal.style.display = 'none';
        wrongModal.style.display = 'none';
        quizModal.style.display = 'none';
        effects = [];
        cannonHealBubbles.length = 0;
gameData.cannonRegenNextAt = 0;
                currentQuizIndex = 0; // ✅ 重置出题索引
        currentQuiz = null;
        quizBank.forEach(q => { q._isAnswered = false; q._selectedIndices = []; });
        updateWallUI();

        updateWaveProgressUI(); // ✅ 新增
        Zombie._nextId = 0;
        initZombies();
    }

function updateEffects() {
    for (let i = effects.length - 1; i >= 0; i--) {
        const e = effects[i];

        if (e.type === 'skull') {
            e.x += e.vx; e.y += e.vy; e.vy += 0.03; e.life -= 0.035;
        }
        else if (e.type === 'text') {
            e.x += e.vx;
            e.y += e.vy;
            e.vy += 0.03;
            e.life -= 0.02;
        }
        else if (e.type === 'bullet') {
            // 目标存活时，每帧追踪它的屏幕锚点（与炮管瞄准点一致）
            if (e.target && !e.target.isDead) {
                e.targetX = e.target.x;
                e.targetY = e.target.y;
            }

            // 按真实时间推进，飞行时长在发射时已按距离算好
            const now = performance.now();
            if (e.bornAt === undefined) e.bornAt = now;
            e.progress = (now - e.bornAt) / (e.duration || 240);

            if (e.progress >= 1) {
                handleBulletHit(e.targetX, e.targetY, e.target);
                effects.splice(i, 1);
                continue;
            }
        }
        else if (e.type === 'shell') {
            const now = performance.now();
            if (e.bornAt === undefined) e.bornAt = now;
            e.progress = (now - e.bornAt) / (e.duration || 140);
            if (e.rot !== undefined) e.rot += e.rotSpeed || 0.15;
            if (e.progress >= 1) {
                const p = worldToScreen(e.endWX, e.endWY);
                const hitY = Math.max(SHOOT_MIN_Y, p.y);
                handleBlastHit(p.x, hitY, e.blastRadius, e.killCount || 1);
                effects.splice(i, 1);
                continue;
            }
        }
        else if (e.type === 'boom') {
            e.life -= 0.08;
        }
        else if (e.type === 'lightning') {
            if (e.delay > 0) {
                e.delay--;
                if (e.delay > 0) continue;
            }

            if (!e.aimed) {
                e.aimed = true;
                const front = zombies
                    .filter(z => !z.isDead && isFinite(z.x) && isFinite(z.y) && z.y >= SHOOT_MIN_Y)
                    .sort((a, b) => b.y - a.y)[0];
                if (!front) { effects.splice(i, 1); continue; }
                const jitter = (Math.random() - 0.5) * 120;
                e.endX = Math.max(0, Math.min(canvas.width, front.x + jitter));
                e.endY = Math.max(SHOOT_MIN_Y, front.y + (Math.random() - 0.5) * 80);
                e.startX = e.endX;
                e.startY = e.endY - 100;
                e.path = null;
            }

            if (!e.soundPlayed) {
                e.soundPlayed = true;
                playSdSound();
                if (e.isLast) {
                    gameData.skillLockUntil = Date.now() + 1000;
                    gameData.cannonCdFreeze = false;
                }
            }

            e.progress += e.speed;
            if (!e.hitDone && e.progress >= 1) {
                handleLightningHit(e.endX, e.endY, e.killCount || 1);
                e.hitDone = true;
            }
            if (e.progress >= 1.5) {
                e.life -= 0.2;
                if (e.life <= 0) { effects.splice(i, 1); continue; }
            }
        }
        else if (e.type === 'lightningSpark') {
            e.x += e.vx; e.y += e.vy;
            e.vy += 0.2;
            e.vx *= 0.96; e.vy *= 0.96;
            e.life -= 0.04;
        }
        else if (e.type === 'shockwaveArc') {
            e.progress += e.speed;

            const t = Math.min(1, e.progress);
            const headWy = 1 - (1 - e.targetWy) * t;

            for (const z of zombies) {
                if (z.isDead) continue;
                if (!isFinite(z.wy)) continue;
                if (z._shockwaveHitId === e.id) continue;

                if (z.wy >= headWy) {
                    z._shockwaveHitId = e.id;
                    killZombie(z, e.damage);
                }
            }

            if (e.progress >= 1.15) {
                effects.splice(i, 1);
                continue;
            }
        }
        else if (e.type === 'wave') {
            e.progress += e.speed;
            if (!e.hitDone && e.progress >= 1) {
                const p = worldToScreen(e.targetWX, e.targetWY);
                handleWaveHit(
                    e.startX, e.startY,
                    p.x, p.y,
                    e.thickness || 22
                );
                e.hitDone = true;
            }
            if (e.progress >= 1.6) {
                effects.splice(i, 1);
                continue;
            }
        }
        else if (e.type === 'waveBurst') {
            e.life -= 0.05;
            e.radius += 2;
        }
        else if (e.type === 'waveSpark') {
            e.x += e.vx; e.y += e.vy;
            e.life -= 0.04;
        }
        else if (e.type === 'boomBig') {
            e.life -= 0.04;
        }
        else if (e.type === 'shockwave') {
            e.life -= 0.05;
            e.radius += (e.maxRadius - e.radius) * 0.1;
        }
        else if (e.type === 'spark') {
            e.x += e.vx; e.y += e.vy;
            e.vy += 0.15;
            e.life -= 0.05;
        }
        else if (e.type === 'smoke') {
            e.x += e.vx; e.y += e.vy;
            e.life -= 0.02;
            e.size += 0.5;
        }
        else if (e.type === 'skill') {
            e.life -= 0.04; e.radius += 2;
        }
        else if (e.type === 'stain') {
            e.life -= 0.004;
        }
        else if (e.type === 'debris') {
            e.life -= 0.004;
        }

        if (e.life <= 0) {
            effects[i] = effects[effects.length - 1];
            effects.pop();
        }
    }
}



    // ==================== 9. UI 更新 ====================
function updateWallUI() {
    const hp = Math.floor(gameData.wallHp);
    const maxHp = gameData.wallMaxHp;
    const pct = maxHp > 0 ? (hp / maxHp) * 100 : 0;

    const text = `🌿 ${hp} / ${maxHp}`;
    const color = pct < 30
        ? '#FF8A8A'
        : (pct < 60 ? '#FFD080' : '#fff');

    if (gameData._wallTextCache !== text) {
        wallText.innerText = text;
        gameData._wallTextCache = text;
    }

    if (gameData._wallColorCache !== color) {
        wallText.style.color = color;
        gameData._wallColorCache = color;
    }
}



// ✅ 更新学习进度条
function updateWaveProgressUI() {
    const total = gameData.maxWave || 1;
    // ✅ 只用答对题数，排除答错
    const current = Math.min(gameData.quizStats.correct || 0, total);
    const pct = (current / total) * 100;

    if (waveProgressFill) waveProgressFill.style.width = pct + '%';
    if (waveProgressText) waveProgressText.innerText = `⭐ ${current} / ${total}`;
}
    // ==================== 10. 击杀与战斗 ====================
function killZombie(z, damage = 1) {
    if (z.isDead) return;
    z.hp -= damage;
    if (z.hp > 0) return;
    z.isDead = true;
    

    

    // ✅ 地面污渍（BOSS 更大更明显）
    const stainScale = z.isBoss ? 0.5 : 1;
    const stainR = (z.r * z.scale) * 1.2 * stainScale;
    // killZombie 里生成污渍前
    const stainCount = effects.filter(e => e.type === 'stain').length;
if (stainCount < 40) {
    
      effects.push({
        type: 'stain',
        x: z.x,
        y: z.y + z.r * z.scale * 0.6,
        r: stainR,
        life: 1,
        seed: Math.random() * 1000,
        isBoss: z.isBoss
    });
    // BOSS掉落污渍时播放死亡音效
        // ✅ BOSS 死亡：大范围落点烟雾（20 团）
    if (z.isBoss) {
        const bossBlastRadius = 120;
        for (let i = 0; i < 20; i++) {
            effects.push({
                type: 'smoke',
                x: z.x + (Math.random() - 0.5) * bossBlastRadius,
                y: z.y + (Math.random() - 0.5) * bossBlastRadius,
                vx: (Math.random() - 0.5) * 0.3,
                vy: -0.2 - Math.random() * 0.3,
                life: 1,
                size: 6 + Math.random() * 6
            });
        }
    
        playZombieHitSound();
        playSdSound();
        playDeadSound();
    }

    // ✅ 新增：污渍上的碎块（样式同僵尸本体的岩石）
    const debrisCount = z.isBoss
    ? 6 + Math.floor(Math.random() * 4) // BOSS：6~9 块
    : 3 + Math.floor(Math.random() * 3); // 普通僵尸：3~5 块

    for (let di = 0; di < debrisCount; di++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = stainR * (0.15 + Math.random() * 0.7);
        effects.push({
            type: 'debris',
            x: z.x + Math.cos(ang) * dist,
            y: z.y + z.r * z.scale * 0.6 + Math.sin(ang) * dist * 0.4, // 压扁贴地
            size: (z.r * z.scale) * (0.18 + Math.random() * 0.22),     // 相对本体比例
            seed: Math.random() * 1000,
            life: 1,
            isBoss: z.isBoss
        });
    }
}


    const screenR = z.r * z.scale;   // ✅ 屏幕半径
    const baseSize = Math.max(14, screenR * 1.1);  // ✅ 下限 14px，避免小字号 emoji 闪烁

    if (currentCorrectText && !currentCorrectIsSpecial) {
        effects.push({
            type: 'text',
            content: currentCorrectText,
            x: z.x, y: z.y,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -0.5 - Math.random() * 1.0,
            life: 1,
            size: baseSize
        });
    } else {
        effects.push({
            type: 'skull',
            x: z.x, y: z.y,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -0.5 - Math.random() * 1.0,
            life: 1,
            size: baseSize
        });
    }
}
function fireBullet() {
    if (gameData.gameOver || gameData.gameWon) return;

    // 大招释放期间暂停射击
    if (gameData.waveReleaseUntil > 0) return;

    if (effects.some(e =>
        e.type === 'shell' ||
        e.type === 'wave' ||
        e.type === 'shockwaveArc'
    )) return;

    let target = null;
    let minDist = Infinity;

    for (let z of zombies) {
        if (z.isDead) continue;
        if (!isFinite(z.x) || !isFinite(z.y)) continue;
        if (z.y < SHOOT_MIN_Y) continue;

        const d = Math.hypot(
            z.x - cannon.x,
            z.y - cannon.y
        );

        if (d < minDist) {
            minDist = d;
            target = z;
        }
    }

    if (target) {
        cannon.angle = Math.atan2(
            target.y - cannon.y,
            target.x - cannon.x
        );

        gameData.cannonBulletTimer = gameData.cannonBulletMax;

        // 按屏幕距离决定飞行时长
        const flyDist = Math.hypot(target.x - cannon.x, target.y - cannon.y);
        const flyDuration = Math.max(90, Math.min(400, flyDist * 0.7));

        effects.push({
            type: 'bullet',
            startX: cannon.x,
            startY: cannon.y,
            target: target,
            targetX: target.x,
            targetY: target.y,
            progress: 0,
            speed: 0.05,
            bornAt: performance.now(),
            duration: flyDuration
        });

        playShootSound();
        spawnMuzzleFlash(1.2);
    }
}




function handleBulletHit(x, y, target = null) {
    // ✅ 10% 概率播放僵尸命中音效
    if (Math.random() < 0.05) playZombieHitSound();

    let nearestZombie = null;

    // 子弹绑定的目标仍存活：直接命中它，避免落点误差导致打空
    if (target && !target.isDead) {
        nearestZombie = target;
    } else {
        // 目标已死亡：保留原来的落点范围检测，可能命中附近其他僵尸
        let minDist = Infinity;

        for (let z of zombies) {
            if (z.isDead) continue;

            const hitR = Math.max(25, z.r * z.scale * 0.8);
            const d = Math.hypot(z.x - x, z.y - y);

            if (d < hitR && d < minDist) {
                minDist = d;
                nearestZombie = z;
            }
        }
    }

    // 普攻仍然只击杀一个目标
    if (nearestZombie) {
        killZombie(nearestZombie);
    }

    if (nearestZombie && !gameData.lastQuizTime) {
        gameData.lastQuizTime = Date.now();
    }

    // ✅ 射击爆炸半径
    const blastRadius = 10;

    // 1. 核心火球
    effects.push({
        type: 'boomBig',
        x,
        y,
        radius: blastRadius,
        life: 1
    });

    // 3. 火花碎片
    for (let i = 0; i < 1; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;

        effects.push({
            type: 'spark',
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            life: 1,
            size: 1 + Math.random() * 2,
            rand: Math.random()
        });
    }

    // 4. 浓烟
    for (let i = 0; i < 2; i++) {
        effects.push({
            type: 'smoke',
            x: x + (Math.random() - 0.5) * blastRadius,
            y: y + (Math.random() - 0.5) * blastRadius,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -0.2 - Math.random() * 0.3,
            life: 1,
            size: 6 + Math.random() * 6
        });
    }
}



// ==================== 技能选择（随机炮轰 / 闪电 / 镭射） ====================
function fireSkill() {
    if (gameData.gameOver || gameData.gameWon) return;

    const rnd = Math.random();
    let pick;

    if (rnd < 0.25)       pick = 'blast';      // 炮轰
    else if (rnd < 0.50)  pick = 'lightning';  // 雷击
    else if (rnd < 0.75)  pick = 'wave';       // 镭射
    else                  pick = 'shockwave';  // 光波

    gameData.cannonCdSkill = pick;

    if (pick === 'blast') {
        fireCannonBlast();
        gameData.skillLockUntil = Date.now() + 1000;
    } else if (pick === 'lightning') {
        fireLightningSkill();
    } else if (pick === 'wave') {
        gameData.waveReleaseUntil = Date.now() + gameData.waveDuration * 1000;
        gameData.waveFireTimer = gameData.waveFixedSpeed;
        gameData.cannonCdTimer = gameData.cannonCdMax;
        gameData.cannonCdFreeze = true;
        gameData.skillLockUntil = gameData.waveReleaseUntil;
        fireWaveBasic();
    } else if (pick === 'shockwave') {
        fireShockwave();
        gameData.skillLockUntil = Date.now() + 1000;
    }
}




// ==================== 光波大招（横向弧形推进） ====================
let _shockwaveSeq = 0;

function fireShockwave() {
    if (gameData.gameOver || gameData.gameWon) return;

        const lvl = Math.min(10, Math.max(1, gameData.shockwaveLevel || 1));

    // 目标线：1级50% → 10级5%（每级 -5%）
    const yPct = [0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2, 0.15, 0.1, 0.05][lvl - 1];

    const targetScreenY = canvas.height * yPct;

    // 屏幕 y 反推世界深度 wy
    let targetWy = (targetScreenY - PERSPECTIVE.roadTopY) /
                   (PERSPECTIVE.roadBottomY - PERSPECTIVE.roadTopY);
    targetWy = Math.max(0, Math.min(1, targetWy));
    
    // ✅ 射程范围内没有怪就不放（不消耗冷却，下一帧继续随机大招）
    const hasTargetInRange = zombies.some(z =>
        !z.isDead &&
        isFinite(z.wy) &&
        z.wy >= targetWy       // wy 越大越靠近屏幕下方，即在光波扫过的范围内
    );
    if (!hasTargetInRange) return;

    effects.push({
        type: 'shockwaveArc',
        id: ++_shockwaveSeq,
        targetWy: targetWy,
        progress: 0,
        speed: 0.08,          // 约 0.2 秒扫完全程
        level: lvl,
        damage: lvl * 10      // BOSS 扣血：10 / 20 / 30 / 40
    });

    gameData.cannonCdTimer = gameData.cannonCdMax;
    gameData.cannonBulletTimer = gameData.cannonBulletMax;
    playWaveSound();
    playDeadSound();
    // ✅ 10% 概率播放僵尸命中音效
    if (Math.random() < 0.05) playZombieHitSound();
}


// ==================== 射击升级形态：镭射 ====================
function fireWaveBasic() {
    if (gameData.gameOver || gameData.gameWon) return;

    let frontZombies = zombies.filter(z =>
        !z.isDead && isFinite(z.x) && isFinite(z.y) && z.y >= SHOOT_MIN_Y
    );
    if (frontZombies.length === 0) return;

    frontZombies.sort((a, b) => a.y - b.y);
    const farthestZ = frontZombies[0];

    // ✅ 炮口朝向最远僵尸（镭射目标）
    cannon.angle = Math.atan2(farthestZ.y - cannon.y, farthestZ.x - cannon.x);

    const waveWidth = 30;

        effects.push({
        type: 'wave',
        startX: cannon.x, startY: cannon.y,
        targetWX: farthestZ.wx, targetWY: farthestZ.wy,
        progress: 0,
        speed: 0.15,
        hitDone: false,
        thickness: waveWidth,
        screenY: cannon.y,
        level: WAVE_DURATIONS.indexOf(gameData.waveDuration) >= 0
            ? WAVE_DURATIONS.indexOf(gameData.waveDuration) + 1
            : 1
    });


    
    playWaveSound();
}
function playWaveSound() {
    if (window._sfxEnabled === false) return;
    const ac = ensureAudio(); if (!ac) return;
    const t = ac.currentTime;
    // 低频扫频 + 白噪，模拟"嗡——"
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.5);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(t); osc.stop(t + 0.6);
}

// ✅ 炮口小火光（power 控制大小：炮轰用 1.2，射击用 0.5）
function spawnMuzzleFlash(power = 1) {
    // 炮管末端位置：barrelX(10) + barrelLen(34) = 44
    const dist = 44;
    const mx = cannon.x + Math.cos(cannon.angle) * dist;
    const my = cannon.y + Math.sin(cannon.angle) * dist;

    // 主火光
    effects.push({
        type: 'boomBig',
        x: mx,
        y: my,
        radius: 10 * power,
        life: 1
    });

    // 火花（顺着炮管方向喷出）
    const sparkCount = Math.round(4 * power) + 2;
    for (let i = 0; i < sparkCount; i++) {
        const a = cannon.angle + (Math.random() - 0.5) * 1.0;
        const sp = 2 + Math.random() * 3;
        effects.push({
            type: 'spark',
            x: mx,
            y: my,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 1,
            size: 1 + Math.random() * 1.8,
            rand: Math.random()
        });
    }

    // 硝烟
    for (let i = 0; i < 2; i++) {
        effects.push({
            type: 'smoke',
            x: mx + (Math.random() - 0.5) * 8,
            y: my + (Math.random() - 0.5) * 8,
            vx: Math.cos(cannon.angle) * 0.3 + (Math.random() - 0.5) * 0.2,
            vy: Math.sin(cannon.angle) * 0.3 - 0.2 - Math.random() * 0.2,
            life: 1,
            size: 4 + Math.random() * 4
        });
    }
}

function fireCannonBlast() {
    if (gameData.gameOver || gameData.gameWon) return;

    const frontZombies = zombies.filter(z =>
        !z.isDead &&
        isFinite(z.x) &&
        isFinite(z.y) &&
        z.y >= SHOOT_MIN_Y
    );

    if (frontZombies.length === 0) return;

    // 选择最靠近防线的僵尸作为炮轰目标
    frontZombies.sort((a, b) => b.y - a.y);
    const centerZ = frontZombies[0];

    // 计算炮弹实际飞向的屏幕坐标
    const blastTarget = worldToScreen(
        centerZ.wx,
        centerZ.wy
    );

    // 发射瞬间，让炮管与炮弹飞行方向保持一致
    cannon.angle = Math.atan2(
        blastTarget.y - cannon.y,
        blastTarget.x - cannon.x
    );

    // 爆炸半径随炮轰等级增长
    const blastRadius = Math.min(
        180,
        60 + (gameData.cannonKillCount - 1) * 12
    );

    effects.push({
        type: 'shell',
        startX: cannon.x,
        startY: cannon.y,
        endWX: centerZ.wx,
        endWY: centerZ.wy,
                progress: 0,
        speed: 0.12,
        bornAt: performance.now(),
        duration: 140,
        blastRadius: blastRadius,

        rot: Math.random() * Math.PI * 2,
        rotSpeed: 0.15 + Math.random() * 0.1,
        killCount: gameData.cannonKillCount
    });

    gameData.cannonCdTimer = gameData.cannonCdMax;

    playBzSound();
    spawnMuzzleFlash(1.2);
}


// ==================== 雷电技能 ====================
function fireLightningSkill() {
    if (gameData.gameOver || gameData.gameWon) return;

    let frontZombies = zombies.filter(z =>
        !z.isDead && isFinite(z.x) && isFinite(z.y) && z.y >= SHOOT_MIN_Y
    );
    if (frontZombies.length === 0) return;

    frontZombies.sort((a, b) => b.y - a.y);
    const centerZ = frontZombies[0];

// ✅ 闪电道数由等级决定：1~4 道
const boltCount = gameData.lightningCount;


    for (let i = 0; i < boltCount; i++) {
        // ✅ 每道闪电在中心僵尸 x 附近随机偏移（±60px）
        const offsetX = (Math.random() - 0.5) * 120;
        const boltX = centerZ.x + offsetX;

        // ✅ 每道闪电独立随机宽度 6~10
        const boltWidth = 10 + Math.random() * 4;

        // ✅ 每道闪电独立随机目标 y（在最靠前僵尸附近 ±40px）
        const targetY = Math.max(SHOOT_MIN_Y, centerZ.y + (Math.random() - 0.5) * 80);

        effects.push({
    type: 'lightning',
    startX: boltX, startY: targetY - 100,
    endX: boltX, endY: targetY,
    progress: 0,
    speed: 0.5 + Math.random() * 0.2,
    boltWidth: boltWidth,
    killCount: gameData.lightningPerKill,

    path: null,
    hitDone: false,
    life: 1,
    delay: i * 42,                // ✅ 第 i 道延迟 42 帧（约 0.74 秒）依次落下
isLast: i === boltCount - 1   // ✅ 标记最后一道
});
    }

        gameData.cannonCdTimer = gameData.cannonCdMax;
    gameData.cannonCdFreeze = true;   // ✅ 冻结冷却，等最后一道闪电激活才倒计时
    gameData.cannonCdSkill = 'lightning';
}


function buildLightningPath(sx, sy, ex, ey, depth, offset, startWidth, endWidth, path) {
    if (depth <= 0) {
        path.push({ x1: sx, y1: sy, x2: ex, y2: ey, width1: startWidth, width2: endWidth });
        return;
    }
    const mx = (sx + ex) / 2 + (Math.random() - 0.5) * offset;
    const my = (sy + ey) / 2 + (Math.random() - 0.5) * offset;
    const midWidth = (startWidth + endWidth) / 2 + (Math.random() - 0.5) * 1.5;
    buildLightningPath(sx, sy, mx, my, depth - 1, offset * 0.65, startWidth, midWidth, path);
    buildLightningPath(mx, my, ex, ey, depth - 1, offset * 0.65, midWidth, endWidth, path);
}
function drawLightningGlow(path, scale, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const seg of path) {
        ctx.lineWidth = Math.max(0.5, (seg.width1 + seg.width2) / 2 * scale);
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
    }
    ctx.restore();
}
function handleLightningHit(x, y, killCount = 1) {
    // ✅ 10% 概率播放僵尸命中音效
    if (Math.random() < 0.05) playZombieHitSound();
    playDeadSound();

    // ✅ 按屏幕 y 从大到小，取前 killCount 个杀掉（和炮轰一致）
    const sorted = zombies
        .filter(z => !z.isDead && isFinite(z.x) && isFinite(z.y))
        .sort((a, b) => b.y - a.y);

        let killed = 0;
    for (const z of sorted) {
    if (killed >= killCount) break;
    const d = Math.hypot(z.x - x, z.y - y);
    if (d <= 120) {
        killZombie(z);
        killed++;
    }
}

    // ✅ 落点范围内一个怪都没有 → 不炸、不冒火，直接返回
    if (killed === 0) return;

    if (!gameData.lastQuizTime) {
        gameData.lastQuizTime = Date.now();
    }

    // 击中闪电爆炸特效
    effects.push({ type: 'boomBig', x, y, radius: 5, life: 1 });




    // ✅ 落点烟雾（用闪电落点半径 120，局部定义避免引用未声明变量）
    const blastRadius = 120;
    for (let i = 0; i < 20; i++) {
        effects.push({
            type: 'smoke',
            x: x + (Math.random() - 0.5) * blastRadius,
            y: y + (Math.random() - 0.5) * blastRadius,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -0.2 - Math.random() * 0.3,
            life: 1,
            size: 6 + Math.random() * 6
        });
    }
}


function handleWaveHit(sx, sy, ex, ey, waveWidth = 22) {
    // ✅ 10% 概率播放僵尸命中音效
    if (Math.random() < 0.05) playZombieHitSound();

    let killed = 0;

    for (const z of zombies) {
        if (z.isDead || !isFinite(z.x) || !isFinite(z.y)) continue;



        const localHalfW = (waveWidth / 2) * z.scale;
        const dx = ex - sx;
        const dy = ey - sy;
        const lenSq = dx * dx + dy * dy;

        let t = 0;

        if (lenSq > 0) {
            t = ((z.x - sx) * dx + (z.y - sy) * dy) / lenSq;
            t = Math.max(0, Math.min(1, t));
        }

        const projX = sx + dx * t;
        const projY = sy + dy * t;
        const dist = Math.hypot(z.x - projX, z.y - projY);
        const inBeam = dist <= localHalfW;

        const inFullHeight =
            (z.y >= 0 && z.y <= canvas.height) &&
            (Math.abs(z.x - projX) <= localHalfW);

        if (inBeam || inFullHeight) {
            killZombie(z);

            // 被击杀僵尸爆出岩石碎屑
            const sparkCount = z.isBoss ? 2 : 1;

            for (let i = 0; i < sparkCount; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 1 + Math.random() * 3;

                effects.push({
                    type: 'spark',
                    x: z.x,
                    y: z.y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 0.5,
                    life: 1,
                    size: 1 + Math.random() * 2,
                    rand: Math.random()
                });
            }

            killed++;
        }
    }

    // 镭射命中浓烟特效
    if (killed > 0) {
        const blastRadius = 80;

        for (let i = 0; i < 2; i++) {
            effects.push({
                type: 'smoke',
                x: ex + (Math.random() - 0.5) * blastRadius,
                y: ey + (Math.random() - 0.5) * blastRadius,
                vx: (Math.random() - 0.5) * 0.3,
                vy: -0.2 - Math.random() * 0.3,
                life: 1,
                size: 6 + Math.random() * 6
            });
        }
    }

    if (killed > 0 && !gameData.lastQuizTime) {
        gameData.lastQuizTime = Date.now();
    }
}

function handleBlastHit(x, y, radius, killCount = 1) {
    // ✅ 10% 概率播放僵尸命中音效
    if (Math.random() < 0.05) playZombieHitSound();

    // ✅ 按屏幕 y 从大到小（最靠前），取前 killCount 个杀掉
    const sorted = zombies
    .filter(z => !z.isDead && isFinite(z.x) && isFinite(z.y))
    .sort((a, b) => b.y - a.y);


    let killed = 0;

    for (const z of sorted) {
        if (killed >= killCount) break;

        const d = Math.hypot(z.x - x, z.y - y);

        if (d <= radius * 2) {
            z.knockback(5);
            killZombie(z);
            killed++;
        }
    }

    if (killed > 0) {
        if (!gameData.lastQuizTime) {
            gameData.lastQuizTime = Date.now();
        }
    }

    // 爆炸特效不变
    effects.push({ type: 'boomBig', x, y, radius, life: 0.8 });

    // 炮轰落点大量烟雾
    const blastRadius = 120;

    for (let i = 0; i < 20; i++) {
        effects.push({
            type: 'smoke',
            x: x + (Math.random() - 0.5) * blastRadius,
            y: y + (Math.random() - 0.5) * blastRadius,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -0.2 - Math.random() * 0.3,
            life: 1.1,
            size: 6 + Math.random() * 6
        });
    }
}



    function resolveCollisions() {
    const nearZombies = zombies.filter(z => !z.isDead && z.wy > 0.4);
    for (let i = 0; i < nearZombies.length; i++) {
        let a = nearZombies[i];
        if (a.isDead) continue;
        for (let j = i + 1; j < nearZombies.length; j++) {
            let b = nearZombies[j];
            if (b.isDead) continue;
            let dx = a.x - b.x, dy = a.y - b.y;
            let dist = Math.hypot(dx, dy);
            let minDist = a.r + b.r + 1;
            if (dist < minDist && dist > 0.01) {
                let force = (minDist - dist) / minDist * 0.6;
                let angle = Math.atan2(dy, dx);
                a.x += Math.cos(angle) * force;
                a.y += Math.sin(angle) * force;
                b.x -= Math.cos(angle) * force;
                b.y -= Math.sin(angle) * force;
            }
        }
    }
}

// ==================== 音标图片名 → 音标符号映射 ====================
// 按你的题库实际顺序调整。image1 对应第一个音标，image2 第二个……
const IPA_IMAGE_MAP = {
    'image1':  'ɑː',
    'image2':  'ɔ:',
    'image3':  'ɜː',
    'image4':  'i:',
    'image5':  'u:',
    'image6':  'ʌ',
    'image7':  'ɒ',
    'image8':  'ə',
    'image9':  'ɪ',
    'image10': 'ʊ',
    'image11': 'e',
    'image12': 'æ',
    'image13': 'aɪ',
    'image14': 'eɪ',
    'image15': 'ɔɪ',
    'image16': 'aʊ',
    'image17': 'əʊ',
    'image18': 'ɪə',
    'image19': 'eə',
    'image20': 'ʊə',
    'image21': 'p',
    'image22': 'b',
    'image23': 't',
    'image24': 'd',
    'image25': 'k',
    'image26': 'g',
    'image27': 'f',
    'image28': 's',
    'image29': 'ʃ',
    'image30': 'θ',
    'image31': 'h',
    'image32': 'v',
    'image33': 'z',
    'image34': 'ʒ',
    'image35': 'ð',
    'image36': 'r',
    'image37': 'ts',
    'image38': 'tʃ',
    'image39': 'tr',
    'image40': 'dz',
    'image41': 'dʒ',
    'image42': 'dr',
    'image43': 'm',
    'image44': 'n',
    'image45': 'ŋ',
    'image46': 'j',
    'image47': 'w',
    'image48': 'l'
};

// 判断是否适合作为"单字飘落特效"
// 判断是否适合作为"飘落文字特效"（1~2 个码点，不含空格/斜杠）
function isGlyphText(str) {
    if (!str) return false;
    const s = String(str).trim().replace(/^\/|\/$/g, '');
    if (!s) return false;
    if (/[\s\/]/.test(s)) return false;
    return Array.from(s).length <= 2;
}
    // ==================== 11. 答题逻辑 ====================
    let currentQuiz = null;

    // ✅ 新增：当前出题索引
let currentQuizIndex = 0;

function showQuiz() {
    if (gameData.quizActive || gameData.gameOver || gameData.gameWon) return;
    if (currentQuizIndex >= quizBank.length) return;

    gameData.quizActive = true;
    gameData.paused = true;
    lowerBGMVolume();

    currentQuiz = quizBank[currentQuizIndex];
    currentQuiz._index = currentQuizIndex;
    currentQuizIndex++;

    quizQuestion.innerText = currentQuiz.q;
    const subtitleEl = document.getElementById('quizSubtitle');
    if (subtitleEl) {
        if (currentQuiz.subtitle && currentQuiz.subtitle.trim()) {
            subtitleEl.innerHTML = currentQuiz.subtitle;
            subtitleEl.style.display = 'block';
        } else {
            subtitleEl.style.display = 'none';
        }
    }
    quizFeedback.innerText = '';
    quizFeedback.className = 'quiz-feedback';

    // ✅ 用 App 的选项渲染方法，支持图片/音频/文本
    const container = document.getElementById('quizOptionsContainer');
    container.innerHTML = '';

    // 模拟一个假的容器结构，让 _updateOptionsHtml 能正常工作
    const fakeContainer = document.createElement('div');
    fakeContainer.className = 'question-item';
    fakeContainer.setAttribute('data-question-id', currentQuiz._questionId);
    fakeContainer.innerHTML = `<div class="options-container"></div>`;
    container.appendChild(fakeContainer);

    // 准备选项数据：把游戏里的 a 数组还原成原系统能识别的内容结构
    const displayOptions = currentQuiz.a.map(opt => {
        const isObj = typeof opt === 'object';
        return {
            text: isObj ? opt.text : opt,
            image: isObj ? opt.image : undefined,
            audio: isObj ? opt.audio : undefined,
            isCorrect: isObj ? opt.isCorrect === true : false
        };
    });

    // 构建一个假的 exam 状态
    const fakeExam = {
        answerState: {
            answeredQuestions: {},
            disabledUntil: {},
            selectedOptions: {}
        }
    };

// ✅ 渲染选项
    App._updateOptionsHtml(
        fakeContainer,
        currentQuiz._originalQ,
        displayOptions,
        fakeExam.answerState,
        fakeExam,
        currentQuiz._questionId
    );

    // ✅ 关键新增：强制加载图片，解决音标图片不显示问题
const optionsContainer = fakeContainer.querySelector('.options-container');
if (optionsContainer && window.ImageManager) {
    // 1. 调用原系统的加载逻辑（尝试一下）
    App._loadImagesInContainer(optionsContainer);
    
    // 2. 兜底增强：手动遍历所有 img 标签，确保图片被正确加载
    const imgElements = optionsContainer.querySelectorAll('img[data-image-path]');
    imgElements.forEach(imgEl => {
        const imagePath = imgEl.getAttribute('data-image-path');
        if (!imagePath) return;
        
        // 如果已经有 src 且不是空的，就跳过
        if (imgEl.src && imgEl.src !== window.location.href) return;
        
        // 手动调用 ImageManager 获取 URL
        ImageManager.getImageUrl(imagePath).then(url => {
            if (url) {
                imgEl.src = url;
                imgEl.style.opacity = '1';
                imgEl.style.transition = 'opacity 0.2s';
            } else {
                // 如果拿不到，就尝试直接用路径（适用于部分不用缓存的场景）
                imgEl.src = imagePath;
            }
        }).catch(e => {
            console.warn('音标图片加载失败:', imagePath, e);
            imgEl.src = imagePath; // 兜底
        });
    });
}
    
    
// ✅ 记录当前题目的正确选项（支持文字、图片、音频）
currentCorrectText = '';
currentCorrectIsSpecial = false;

if (currentQuiz.correctIndices && currentQuiz.correctIndices.length > 0) {
    const correctIdx = currentQuiz.correctIndices[0];
    const correctOpt = currentQuiz.a[correctIdx];

    if (correctOpt) {
        const text = (correctOpt.text || '').trim();
        const hasImage = correctOpt.image && correctOpt.image.trim() !== '';
        const hasAudio = correctOpt.audio && correctOpt.audio.trim() !== '';

        // 1) 优先用文字
        if (text && !hasImage && !hasAudio) {
            if (isGlyphText(text)) {
                currentCorrectText = text.replace(/^\/|\/$/g, ''); // 去斜杠
            } else {
                currentCorrectIsSpecial = true;
            }
        } else {
            // 2) 图片/音频，提取文件名
            let fileName = '';
            if (hasImage) fileName = correctOpt.image.split('/').pop().split('.')[0];
            else if (hasAudio) fileName = correctOpt.audio.split('/').pop().split('.')[0];

            // ✅ 先查映射表（image1 → iː）
            if (fileName && IPA_IMAGE_MAP[fileName]) {
                currentCorrectText = IPA_IMAGE_MAP[fileName];
            }
            // 没命中映射表，再看文件名本身是不是 1~2 字符
            else if (fileName && isGlyphText(fileName)) {
                currentCorrectText = fileName;
            } else {
                currentCorrectIsSpecial = true;
            }
        }
    }
}

    // ✅ 重新绑定点击事件
    fakeContainer.querySelectorAll('.option-item').forEach((item, idx) => {
    item.dataset.gameQuiz = '1';   // ✅ 告诉 _updateOptionsHtml 别覆盖 onclick
    item.onclick = (e) => {
        e.stopPropagation();
        answerQuiz(idx);
    };
});

    quizModal.style.display = 'flex';
}

    // ==================== 答题逻辑（复用原系统） ====================
async function answerQuiz(idx) {
    if (!gameData.quizActive) return;
    if (currentQuiz._isAnswered) return;
    currentQuiz._isAnswered = true;

    // ✅ 兜底：清理过期的答题残留（倒计时回调可能没同步到 gameExam）
    const _qid = currentQuiz._questionId;
    try {
        const _now = Date.now();
        const _cleanup = (ex) => {
            if (!ex?.answerState) return;
            const du = ex.answerState.disabledUntil?.[_qid];
            if (du !== undefined && du <= _now) {
                delete ex.answerState.disabledUntil[_qid];
                delete ex.answerState.answeredQuestions?.[_qid];
            }
        };
        _cleanup(gameExam);
        if (window.App?.exams) {
            for (const catId in window.App.exams) {
                for (const e of (window.App.exams[catId] || [])) {
                    if (e.id === gameExam.id && e !== gameExam) _cleanup(e);
                }
            }
            if (window.Storage?.saveExams) window.Storage.saveExams(window.App.exams);
        }
} catch (e) {
        console.warn('清理过期答题状态失败:', e);
    }

    // ✅ 立即标记选中，同步视觉（在调用 handleOptionClick 之前）
    const optionEls = quizOptionsContainer.querySelectorAll('.option-item');
    if (optionEls[idx]) {
        const el = optionEls[idx];
        el.dataset.tempSelected = '1';
        el.style.background = '#E3EFE9';
        // 把原来的灰色 bolt 换成绿色 bolt
        const oldIcon = el.querySelector('.option-status-icon');
        if (oldIcon) oldIcon.remove();
        el.insertAdjacentHTML('beforeend', `
            <div class="option-status-icon" style="position: absolute; top: 50%; right: 8px; transform: translateY(-50%);">
                <i class="fas fa-bolt" style="color: #10B981; font-size: 12px;"></i>
            </div>
        `);
    }


    const originalQ = currentQuiz._originalQ;
    const originalQuestionId = currentQuiz._questionId;
    const correctCount = currentQuiz.correctIndices ? currentQuiz.correctIndices.length : 1;
    const isMultiChoice = correctCount > 1;

    const prevExam = App.currentExam;
const prevCategory = App.currentCategory;
    App.currentExam = gameExam;
    App.currentCategory = App.categories.find(c => c.id === gameCategoryId) || App.currentCategory;

    try {
        // ===== 多选题：先记录选中，选够了再提交 =====
        if (isMultiChoice) {
            if (!currentQuiz._selectedIndices) currentQuiz._selectedIndices = [];
            const selectedIdx = currentQuiz._selectedIndices.indexOf(idx);
            if (selectedIdx > -1) {
                currentQuiz._selectedIndices.splice(selectedIdx, 1);
            } else {
                currentQuiz._selectedIndices.push(idx);
            }
            
            optionEls.forEach((el, i) => {
                const isSel = currentQuiz._selectedIndices.includes(i);
                el.style.background = isSel ? '#E3EFE9' : '#F0F4EE';
                el.style.borderColor = isSel ? '#89A9BE' : '#E3EFE9';
            });
            
            if (currentQuiz._selectedIndices.length !== correctCount) {
                currentQuiz._isAnswered = false; // 没选够，允许继续选
return;
            }
            
            if (gameExam.answerState.selectedOptions && gameExam.answerState.selectedOptions[originalQuestionId]) {
                gameExam.answerState.selectedOptions[originalQuestionId] = [];
            }
            
            // ✅ 模拟点击，把选项元素作为 event.target 传进去
            const optionElsForSubmit = quizOptionsContainer.querySelectorAll('.option-item');
            for (const selIdx of currentQuiz._selectedIndices) {
                const fakeEvent = { target: optionElsForSubmit[selIdx], stopPropagation: () => {} };
                await App.handleOptionClick(originalQuestionId, selIdx, fakeEvent);
            }
        } else {
            // ===== 单选题 =====
            const optionEls = quizOptionsContainer.querySelectorAll('.option-item');
            const fakeEvent = { target: optionEls[idx], stopPropagation: () => {} };
            await App.handleOptionClick(originalQuestionId, idx, fakeEvent);
        }

        // ===== 读取真实对错 =====
const answeredRecord = gameExam?.answerState?.answeredQuestions?.[originalQuestionId];
        let isCorrect = answeredRecord ? answeredRecord.isCorrect : (currentQuiz.a[idx] && currentQuiz.a[idx].isCorrect);

// ===== 游戏内反馈（只改文字、音效、射速，不冒泡） =====
gameData.quizStats.total++;
if (isCorrect) {
    // ========== 答对：从尚未满级的技能中随机升级 1 个 ==========
        const upgradeSkillNames = ['射击', '炮轰', '雷击', '镭射', '光波'];

    const upgradeCandidates = [];

    // 射击：4帧为满级
    if ((gameData.cannonBulletMax ?? 22) > 4) {
        upgradeCandidates.push(0);
    }


// 炮轰：cannonLevel 到 10 为满级
    if ((gameData.cannonLevel ?? 1) < 10) {
        upgradeCandidates.push(1);
    }


    // 雷击：lightningLevel 到 10 为满级
    if ((gameData.lightningLevel ?? 1) < 10) {
        upgradeCandidates.push(2);
    }


        // 镭射：10级满级（用表尾判断，避免硬编码）
    if ((gameData.waveDuration ?? 1) < WAVE_DURATIONS[WAVE_DURATIONS.length - 1]) {
        upgradeCandidates.push(3);
    }

    // 光波：10级满级
    if ((gameData.shockwaveLevel ?? 1) < 10) {
        upgradeCandidates.push(4);
    }



    // 只从未满级技能中抽取；全部满级时为 -1
    const randomSkill = upgradeCandidates.length > 0
        ? upgradeCandidates[
            Math.floor(Math.random() * upgradeCandidates.length)
        ]
        : -1;

    switch (randomSkill) {
        case 0:
            // 射击：只升级攻速
            gameData.cannonBulletMax = Math.max(
                4,
                (gameData.cannonBulletMax ?? 22) - 2
            );
            break;

        case 1:
            // 炮轰：等级+1，最多10级
            gameData.cannonLevel = Math.min(
                10,
                (gameData.cannonLevel ?? 1) + 1
            );
            applyCannonLevel();
            break;


        case 2: // 雷击
  gameData.lightningLevel = Math.min(10, gameData.lightningLevel + 1);
  applyLightningLevel();
  break;

                case 3: {
            // 镭射：按表取下一级的持续秒数
            const idx = WAVE_DURATIONS.indexOf(gameData.waveDuration);
            const cur = idx >= 0 ? idx : 0;
            const next = Math.min(WAVE_DURATIONS.length - 1, cur + 1);
            gameData.waveDuration = WAVE_DURATIONS[next];
            break;
        }

          case 4:
            gameData.shockwaveLevel = Math.min(
                10,
                (gameData.shockwaveLevel ?? 1) + 1
            );
            break;

    }

    const upgradeResultText = randomSkill === -1
        ? '所有技能已满级'
        : `${upgradeSkillNames[randomSkill]}升1级`;

    console.log(
        "✅答对", upgradeResultText,
        "cannonBulletMax(射击帧)=", gameData.cannonBulletMax,
        "cannonKillCount(炮轰)=", gameData.cannonKillCount,
        "lightningCount(闪电道数)=", gameData.lightningCount,
        "lightningPerKill(闪电单道秒怪)=", gameData.lightningPerKill,
        "waveDuration(镭射持续s)=", gameData.waveDuration
    );

    gameData.quizStats.correct++;

    quizFeedback.innerText = `✅ 回答正确，${upgradeResultText}。`;
    quizFeedback.className = 'quiz-feedback correct';

    if (window.App && typeof window.App.playFastSound === 'function') {
        
    }

} else {
    // ========== 答错：等概率随机降低 1 个技能的等级 ==========
        const downgradeSkillNames = ['射击', '炮轰', '雷击', '镭射', '光波'];
    const randomDowngradeSkill = Math.floor(Math.random() * 5);


    switch (randomDowngradeSkill) {
        case 0:
            // 射击：攻速降低一级，最慢回到22帧
            gameData.cannonBulletMax = Math.min(
                22,
                (gameData.cannonBulletMax ?? 22) + 2
            );
            break;

        case 1:
            // 炮轰：等级-1，最低1级
            gameData.cannonLevel = Math.max(
                1,
                (gameData.cannonLevel ?? 1) - 1
            );
            applyCannonLevel();
            break;


        case 2: // 雷击
  gameData.lightningLevel = Math.max(1, gameData.lightningLevel - 1);
  applyLightningLevel();
  break;

                case 3: {
            // 镭射：按表取上一级，最低1级(1秒)
            const idx = WAVE_DURATIONS.indexOf(gameData.waveDuration);
            const cur = idx >= 0 ? idx : 0;
            const prev = Math.max(0, cur - 1);
            gameData.waveDuration = WAVE_DURATIONS[prev];
            break;
        }

            case 4:
            gameData.shockwaveLevel = Math.max(
                1,
                (gameData.shockwaveLevel ?? 1) - 1
            );
            break;
    }

    console.log(
        "❌答错", downgradeSkillNames[randomDowngradeSkill] + "降1级",
        "cannonBulletMax(射击帧)=", gameData.cannonBulletMax,
        "cannonKillCount(炮轰)=", gameData.cannonKillCount,
        "lightningCount(闪电道数)=", gameData.lightningCount,
        "lightningPerKill(闪电单道秒怪)=", gameData.lightningPerKill,
        "waveDuration(镭射持续s)=", gameData.waveDuration
    );

    gameData.quizStats.wrong++;

    gameData.wrongAnswers.push({
        questionId: originalQuestionId,
        q: currentQuiz.q,
        a: currentQuiz.a.map(o =>
            typeof o === 'object'
                ? {
                    text: o.text,
                    image: o.image,
                    audio: o.audio,
                    isCorrect: o.isCorrect
                }
                : o
        ),
        correctIndices: currentQuiz.correctIndices,
        expl: currentQuiz.expl
    });

    quizFeedback.innerText =
        `❌ 回答错误，${downgradeSkillNames[randomDowngradeSkill]}降1级。`;
    quizFeedback.className = 'quiz-feedback wrong';

    if (window.App && typeof window.App.playFastSound === 'function') {
        window.App.playFastSound('error');
    }
}




        gameData.quizAnswered = (gameData.quizAnswered || 0) + 1;
// ✅ 只有答对才推进度
if (isCorrect) {
    updateWaveProgressUI();
}

        // 同步进度文字
        try {
            const memoryTotal = gameExam.questions.filter(q =>
                (gameExam.answerState?.questionStats?.[q.id]?.correctCount || 0) > 0
            ).length;
            const totalQuestions = gameExam.questions.length;
            const progressTextEl = document.querySelector('.progress-stats-text');
            if (progressTextEl) {
                progressTextEl.innerText = `${memoryTotal}/${totalQuestions}题`;
            }
        } catch(e) {}

        // 禁用选项
        if (quizOptionsContainer) {
            quizOptionsContainer.querySelectorAll('.option-item').forEach(el => {
                el.style.pointerEvents = 'none';
                el.style.opacity = '0.7';
            });
        }

        const tid = setTimeout(() => {
    quizModal.style.display = 'none';
    gameData.quizActive = false;
    gameData.paused = false;
    restoreBGMVolume();
    gameData.lastQuizTime = Date.now();
}, 1200);
gameData._pendingTimeouts.push(tid);  // ✅ 现在 tid 有定义

    } catch(e) {
        console.error('❌ 答题出错:', e);
    } finally {
        App.currentExam = prevExam;
        App.currentCategory = prevCategory;
    }
}


// ==================== 胜利判定（基于原系统进度） ====================

function checkVictory() {
    if (gameData.gameWon || gameData.gameOver) return;
    if (gameData._victoryPending) return; // ✅ 已经排队了，不重复触发

    if (gameData.quizAnswered >= gameData.maxWave) {
        let alive = zombies.filter(z => !z.isDead).length;
        if (alive === 0) {
            gameData._victoryPending = true; // ✅ 标记已排队

            // ✅ 延迟 1 秒再弹报告
            setTimeout(() => {
                if (gameData.gameWon || gameData.gameOver) return; // 期间被中断就不弹
                gameData.gameWon = true;
                gameData.paused = true;
                lowerBGMVolume();

                let s = gameData.quizStats;
                let totalAnswered = gameData.quizAnswered || 0;
                let correctCount = Math.max(0, totalAnswered - (s.wrong || 0));
                let rate = totalAnswered > 0 ? Math.round(correctCount / totalAnswered * 100) : 0;

                victoryStats.innerHTML =
                    `📝 答题总数：<b>${totalAnswered}</b><br>` +
                    `✅ 答对：<b>${correctCount}</b> 题<br>` +
                    `❌ 答错：<b>${s.wrong}</b> 题<br>` +
                    `🎯 正确率：<b>${rate}%</b><br>`;

                const btnShowWrong = document.getElementById('btnShowWrong');
                if (btnShowWrong) {
                    if (gameData.wrongAnswers.length === 0) {
                        btnShowWrong.disabled = true;
                        btnShowWrong.style.opacity = '0.5';
                        btnShowWrong.style.cursor = 'not-allowed';
                        btnShowWrong.innerText = '查看错题';
                    } else {
                        btnShowWrong.disabled = false;
                        btnShowWrong.style.opacity = '1';
                        btnShowWrong.style.cursor = 'pointer';
                        btnShowWrong.innerText = '查看错题';
                    }
                }

                victoryModal.style.display = 'flex';
            }, 1000); // ✅ 1 秒
        }
    }
}


function renderWrongList() {
    if (gameData.wrongAnswers.length === 0) {
        wrongList.innerHTML = '<div class="q-item" style="text-align:center;color:#6B9E8F;">🎉 全部答对，没有错题！</div>';
        return;
    }
    let html = '';
    for (let i = 0; i < gameData.wrongAnswers.length; i++) {
    const q = gameData.wrongAnswers[i];
    html += `<div class="q-item" style="position:relative;">
        <div class="q-title" style="padding-right:90px;">${i+1}. ${q.q}</div>
        <button class="mbtn view-hint-btn" 
            data-question-id="${q.questionId}" 
            style="position:absolute;top:50%;right:8px;transform:translateY(-50%);padding:4px 10px;font-size:12px;font-weight: 600;white-space:nowrap;">
            查看解析
        </button>
    </div>`;
}
    wrongList.innerHTML = html;

    // ✅ 事件委托：点击「查看解析」调 App.showHintModal
    wrongList.onclick = (e) => {
    const btn = e.target.closest('.view-hint-btn');
    if (!btn) return;
    e.stopPropagation();
    const qid = btn.dataset.questionId;

    const prevExam = App.currentExam;
    const prevCategory = App.currentCategory;
    App.currentExam = gameExam;
    App.currentCategory = App.categories.find(c => c.id === gameCategoryId) || App.currentCategory;

    try {
        App.showHintModal(qid);

        // ✅ 等弹窗渲染完，手动补图
        setTimeout(() => {
            const hintContent = document.querySelector('.hint-modal-content');
            if (hintContent && window.ImageManager) {
                hintContent.querySelectorAll('img[data-image-path]').forEach(img => {
                    const path = img.getAttribute('data-image-path');
                    const srcAttr = img.getAttribute('src');
                    if (path && !srcAttr) {
                        ImageManager.getImageUrl(path).then(url => {
                            if (url) img.src = url;
                        }).catch(() => {});
                    }
                });
            }
        }, 100);
    } finally {
        setTimeout(() => {
            App.currentExam = prevExam;
            App.currentCategory = prevCategory;
        }, 1000);
    }
};
}

// ==================== 主循环 ====================
let lastTime = 0;
function gameLoop(timestamp) {
    if (!window._zombieGameRunning) return;  // ✅ 已退出，停止循环
    window._zombieGameRafId = requestAnimationFrame(gameLoop);

    if (lastTime === 0) { lastTime = timestamp; return; }
    lastTime = timestamp;
        if (gameData.gameOver || gameData.gameWon) {
        if (!gameData._staticRendered) { render(); gameData._staticRendered = true; }
        return;
    }
    if (gameData.paused) {
        if (!gameData._staticRendered) { render(); gameData._staticRendered = true; }
        return;
    }
    gameData._staticRendered = false;

    
    
    if (gameData.waveReleaseUntil > 0) {
    const now = Date.now();

    if (now >= gameData.waveReleaseUntil) {
        // 镭射持续结束，恢复大招冷却，并保留 1 秒技能锁定
        gameData.waveReleaseUntil = 0;
        gameData.waveFireTimer = 0;
        gameData.cannonCdFreeze = false;
        gameData.skillLockUntil = now + 1000;
    } else {
        // waveFixedSpeed = 4，即每 4 帧发射一次
        gameData.waveFireTimer--;

        if (gameData.waveFireTimer <= 0) {
            fireWaveBasic();
            gameData.waveFireTimer = gameData.waveFixedSpeed;
        }
    }
}


    // 用 quizAnswered 判断要不要弹题
    if (!gameData.quizActive && gameData.quizAnswered < gameData.maxWave) {
    const now = Date.now();
    const quizDue = gameData.lastQuizTime > 0 &&
                    now - gameData.lastQuizTime > gameData.nextQuizTime;
    const skillLocked = now < gameData.skillLockUntil;

    if (quizDue && !skillLocked) {
        showQuiz();
    }
    // ✅ 如果 quizDue 但被 skillLocked 挡住，顺延：把 lastQuizTime 往后推
    else if (quizDue && skillLocked) {
        // 顺延到 skillLockUntil 之后
        gameData.lastQuizTime = gameData.skillLockUntil - gameData.nextQuizTime;
    }
}

    // ✅ 先判断炮轰
if (gameData.cannonCdTimer > 0) {
    if (!gameData.cannonCdFreeze) {   // ✅ 冻结期间不递减
        gameData.cannonCdTimer--;
    }
} else {
    fireSkill();          // ✅ 随机炮轰 / 镭射
    gameData.cannonBulletTimer = gameData.cannonBulletMax;
}

// ✅ 再判断射击
if (gameData.cannonBulletTimer > 0) {
    gameData.cannonBulletTimer--;
} else {
    fireBullet();
}

    for (let z of zombies) z.update();
    resolveCollisions();
    replenishZombies();
    updateEffects();
    updateCannonRegen();

// ✅ 兜底：闪电全部消失（含被丢弃）但 freeze 还在 → 强制解冻并锁 1 秒
if (gameData.cannonCdFreeze &&
    gameData.waveReleaseUntil <= 0 &&
    !effects.some(e => e.type === 'lightning')) {

    gameData.cannonCdFreeze = false;
    gameData.skillLockUntil = Date.now() + 1000;
}
    updateWallUI();
    checkVictory();
    render();

    
}

// ✅ 镭射固定配色：鲜艳绯红（所有等级同色）
const LASER_COLORS = Array.from({ length: 10 }, () => ({
    outer: 'rgba(255, 0, 40, 0.24)',
    mid:   'rgba(255, 45, 75, 0.48)',
    inner: 'rgba(255, 170, 175, 0.78)',
    light: '255, 120, 135'
}));


// ✅ 光波固定配色：鲜艳翠绿（所有等级同色）
const SHOCKWAVE_COLORS = Array.from({ length: 10 }, () => ({
    glow: 'rgba(0, 255, 80, 0.52)',
    mid:  'rgba(110, 255, 150, 0.84)',
    core: 'rgba(225, 255, 235, 0.98)'
}));

// ✅ 防护墙绘制：横跨整个屏幕宽度，贴在僵尸攻击线位置
function drawDefenseWall() {
    const img = window._zombieWallImg;
    if (!img || !img.complete || img.naturalWidth === 0) return;
    if (!canvas.width) return;

    const wallH = 150;                          // 墙显示高度（改这个调大小）
    const wallY = LANE_BOTTOM - 10;             // 墙顶部位置（改这个调上下）
    ctx.drawImage(img, 0, wallY, canvas.width, wallH);
}

    // ==================== 14. 渲染 ====================
    function render() {
    // ===== 0. 背景 =====
if (gameBgReady) {
    // 背景图铺满画布（cover 模式，保持比例裁切）
    const imgRatio = gameBgImg.width / gameBgImg.height;
    const canvasRatio = canvas.width / canvas.height;
    let drawW, drawH, drawX, drawY;
    if (canvasRatio > imgRatio) {
        // 画布更宽 → 按宽度铺满，高度裁切
        drawW = canvas.width;
        drawH = canvas.width / imgRatio;
        drawX = 0;
        drawY = (canvas.height - drawH) / 2;
    } else {
        // 画布更高 → 按高度铺满，宽度裁切
        drawH = canvas.height;
        drawW = canvas.height * imgRatio;
        drawX = (canvas.width - drawW) / 2;
        drawY = 0;
    }
    ctx.drawImage(gameBgImg, drawX, drawY, drawW, drawH);
} else {
    // 加载中/失败，用原纯色兜底
    ctx.fillStyle = '#E8EBE6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}




// ===== 6.5 地面污渍（在僵尸下面，贴地） =====
for (const e of effects) {
    if (e.type !== 'stain') continue;
    if (e.life <= 0) continue;

    const alpha = Math.min(1, e.life) * 0.35;  // 最浓 0.35，渐隐
    const r = e.r;

    // 伪随机形状（用 seed 保证每帧稳定）
    const rand = (i) => {
        const v = Math.sin(e.seed + i * 12.9898) * 43758.5453;
        return v - Math.floor(v);
    };

    ctx.save();
    ctx.globalAlpha = alpha;

    // 主污渍（不规则多边形，暗灰绿）
    ctx.fillStyle = e.isBoss ? 'rgba(60, 20, 20, 1)' : 'rgba(40, 45, 40, 1)';
    ctx.beginPath();
    // ✅ BOSS污渍更大，增加顶点数量，保证轮廓圆滑
const points = e.isBoss ? 12 : 8;
for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const rr = r * (0.7 + rand(i) * 0.5);
    const px = e.x + Math.cos(a) * rr;
    const py = e.y + Math.sin(a) * rr * 0.4;  // 压扁，贴地
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
}
ctx.closePath();
ctx.fill();
// 内层深色（更浓）
ctx.fillStyle = e.isBoss ? 'rgba(40, 10, 10, 1)' : 'rgba(25, 30, 25, 1)';
ctx.beginPath();
for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const rr = r * (0.4 + rand(i + 10) * 0.3);
    const px = e.x + Math.cos(a) * rr;
    const py = e.y + Math.sin(a) * rr * 0.4;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
}
ctx.closePath();

    ctx.fill();

    // 飞溅小点
    ctx.fillStyle = e.isBoss ? 'rgba(50, 15, 15, 0.8)' : 'rgba(35, 40, 35, 0.8)';
    for (let i = 0; i < 5; i++) {
        const a = rand(i + 20) * Math.PI * 2;
        const d = r * (0.8 + rand(i + 30) * 0.6);
        const sx = e.x + Math.cos(a) * d;
        const sy = e.y + Math.sin(a) * d * 0.4;
        ctx.beginPath();
        ctx.arc(sx, sy, r * (0.05 + rand(i + 40) * 0.08), 0, Math.PI * 2);
        ctx.fill();
    }

        ctx.restore();
}

    // ===== 6.6 地面碎块（样式同僵尸本体，贴地压扁） =====
    for (const e of effects) {
        if (e.type !== 'debris' || e.life <= 0) continue;
        const r = e.size;
        const x = e.x, y = e.y;
        const seed = e.seed;
        const rand = (i) => {
            const v = Math.sin(seed + i * 12.9898) * 43758.5453;
            return v - Math.floor(v);
        };

        ctx.save();
        ctx.globalAlpha = Math.min(1, e.life * 1.2);

        // 1. 底层大岩石（深色，压扁贴地）
        ctx.fillStyle = '#4A4F4A';
        ctx.beginPath();
        const bp = 7;
        for (let i = 0; i < bp; i++) {
            const a = (i / bp) * Math.PI * 2 - Math.PI / 2;
            const rr = r * (0.8 + rand(i) * 0.25);
            const px = x + Math.cos(a) * rr;
            const py = y + Math.sin(a) * rr * 0.55;   // 压扁
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // 2. 中层岩石（主色）
        ctx.fillStyle = '#6B716B';
        ctx.beginPath();
        for (let i = 0; i < bp; i++) {
            const a = (i / bp) * Math.PI * 2 - Math.PI / 2 + 0.2;
            const rr = r * (0.6 + rand(i + 10) * 0.2);
            const px = x + Math.cos(a) * rr;
            const py = y + Math.sin(a) * rr * 0.5;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // 3. 顶部高光（亮色偏左上）
        ctx.fillStyle = '#8A908A';
        ctx.beginPath();
        const hp = 5;
        for (let i = 0; i < hp; i++) {
            const a = (i / hp) * Math.PI * 2 - Math.PI * 0.75;
            const rr = r * (0.32 + rand(i + 20) * 0.12);
            const px = x - r * 0.15 + Math.cos(a) * rr;
            const py = y - r * 0.15 + Math.sin(a) * rr * 0.5;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // 4. 裂纹（太小就不画）
        if (r > 4) {
            ctx.strokeStyle = 'rgba(30, 32, 30, 0.6)';
            ctx.lineWidth = Math.max(0.8, r * 0.1);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(x - r * 0.3, y - r * 0.12);
            ctx.lineTo(x, y + r * 0.06);
            ctx.lineTo(x + r * 0.25, y - r * 0.04);
            ctx.stroke();
        }

        ctx.restore();
    }


    // ===== 7. 画僵尸（按 wy 深度排序：远的先画，近的后画覆盖） =====
        // ✅ 倒序遍历（数组按 spawnId 递增），省掉每帧 3 次 filter + 1 次 sort
    const normalZ = _drawNormal; normalZ.length = 0;
    const bossZ = _drawBoss; bossZ.length = 0;
    for (let i = zombies.length - 1; i >= 0; i--) {
        const z = zombies[i];
        if (z.isDead || z.wy <= -0.2) continue;
        (z.isBoss ? bossZ : normalZ).push(z);
    }


for (const z of normalZ) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * z.scale;
    z.draw();
    ctx.restore();
}
for (const z of bossZ) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * z.scale;
    z.draw();
    ctx.restore();
}


//防护墙
    // ===== 防护墙（挡在所有僵尸前面） =====
    drawDefenseWall();

    // ===== 8. 画特效 =====
    // ------------------------------------------------
    // 第一轮：非文字/骷髅的实体特效（bullet/shell/boom/...）
    // ------------------------------------------------
    for (let e of effects) {
        if (e.type === 'skull' || e.type === 'text') continue;

                        else if (e.type === 'bullet') {
            // ===== 位置计算 =====
            let endX, endY;
            if (e.endWX !== undefined) {
                const endP = worldToScreen(e.endWX, e.endWY);
                endX = endP.x;
                endY = endP.y;
            } else {
                endX = e.targetX;
                endY = e.targetY;
            }
            const cxp = e.startX + (endX - e.startX) * e.progress;
            const cyp = e.startY + (endY - e.startY) * e.progress;

            // ===== 地面投影 =====
            ctx.fillStyle = 'rgba(0,0,0,0.12)';
            ctx.beginPath();
            ctx.ellipse(cxp, cyp + 6, 5, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // ===== 飞行方向（起点 → 终点，稳定不抖） =====
            const ang = Math.atan2(endY - e.startY, endX - e.startX);
            const ux = Math.cos(ang);
            const uy = Math.sin(ang);
            const px = -uy;
            const py = ux;

            const radius = 4.5;
            const headHalf = radius * 0.85;
            const trailLen = 24;
            const now = performance.now();
            const flick = 1 + Math.sin(now * 0.02 + e.startX * 0.1) * 0.12;

            ctx.save();

            // ===== 1. 锥形火焰拖尾 =====
            const tailX = cxp - ux * trailLen * flick;
            const tailY = cyp - uy * trailLen * flick;

            const trailGrad = ctx.createLinearGradient(cxp, cyp, tailX, tailY);
            trailGrad.addColorStop(0,    'rgba(255, 245, 190, 0.95)');
            trailGrad.addColorStop(0.25, 'rgba(255, 180, 50, 0.70)');
            trailGrad.addColorStop(0.60, 'rgba(255, 95, 15, 0.32)');
            trailGrad.addColorStop(1,    'rgba(160, 25, 0, 0)');

            ctx.fillStyle = trailGrad;
            ctx.beginPath();
            ctx.moveTo(cxp + px * headHalf, cyp + py * headHalf);
            ctx.quadraticCurveTo(
                cxp - ux * trailLen * 0.45 + px * headHalf * 0.6,
                cyp - uy * trailLen * 0.45 + py * headHalf * 0.6,
                tailX, tailY
            );
            ctx.quadraticCurveTo(
                cxp - ux * trailLen * 0.45 - px * headHalf * 0.6,
                cyp - uy * trailLen * 0.45 - py * headHalf * 0.6,
                cxp - px * headHalf, cyp - py * headHalf
            );
            ctx.closePath();
            ctx.fill();

            // ===== 2. 头部外焰光晕 =====
            const glowR = radius * 2.4 * flick;
            const fireGlow = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, glowR);
            fireGlow.addColorStop(0,    'rgba(255, 255, 200, 0.90)');
            fireGlow.addColorStop(0.30, 'rgba(255, 205, 70, 0.60)');
            fireGlow.addColorStop(0.65, 'rgba(255, 110, 20, 0.28)');
            fireGlow.addColorStop(1,    'rgba(255, 60, 0, 0)');
            ctx.fillStyle = fireGlow;
            ctx.beginPath();
            ctx.arc(cxp, cyp, glowR, 0, Math.PI * 2);
            ctx.fill();

            // ===== 3. 白热内核 =====
            const fireCore = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, radius);
            fireCore.addColorStop(0,    '#ffffff');
            fireCore.addColorStop(0.35, '#fff4b0');
            fireCore.addColorStop(0.75, '#ffbe3d');
            fireCore.addColorStop(1,    '#ff5500');
            ctx.fillStyle = fireCore;
            ctx.beginPath();
            ctx.arc(cxp, cyp, radius * flick, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }


                else if (e.type === 'shell') {
            // ===== 位置计算 =====
            let endX, endY;
            if (e.endWX !== undefined) {
                const endP = worldToScreen(e.endWX, e.endWY);
                endX = endP.x;
                endY = endP.y;
            } else {
                endX = e.targetX;
                endY = e.targetY;
            }
            const cxp = e.startX + (endX - e.startX) * e.progress;
            const cyp = e.startY + (endY - e.startY) * e.progress;

            // ===== 飞行方向 =====
            const ang = Math.atan2(endY - e.startY, endX - e.startX);
            const ux = Math.cos(ang);
            const uy = Math.sin(ang);
            const px = -uy;
            const py = ux;

            // 火核大小随炮轰等级（爆炸半径）变大
            const coreR = 6 + (e.blastRadius || 60) * 0.05;
            const now = performance.now();
            const flick = 1 + Math.sin(now * 0.025 + (e.rot || 0) * 3) * 0.10;
            const trailLen = coreR * 4.2 * flick;
            const headHalf = coreR * 0.85;

            ctx.save();

            // ===== 1. 地面热影 =====
            ctx.fillStyle = 'rgba(255, 120, 20, 0.12)';
            ctx.beginPath();
            ctx.ellipse(cxp, cyp + 8, coreR * 1.1, coreR * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();

            // ===== 2. 锥形火焰拖尾 =====
            const tailX = cxp - ux * trailLen;
            const tailY = cyp - uy * trailLen;

            const trailGrad = ctx.createLinearGradient(cxp, cyp, tailX, tailY);
            trailGrad.addColorStop(0,    'rgba(255, 250, 210, 0.98)');
            trailGrad.addColorStop(0.18, 'rgba(255, 205, 80, 0.85)');
            trailGrad.addColorStop(0.45, 'rgba(255, 130, 20, 0.50)');
            trailGrad.addColorStop(0.75, 'rgba(220, 60, 0, 0.22)');
            trailGrad.addColorStop(1,    'rgba(120, 20, 0, 0)');

            ctx.fillStyle = trailGrad;
            ctx.beginPath();
            ctx.moveTo(cxp + px * headHalf, cyp + py * headHalf);
            ctx.quadraticCurveTo(
                cxp - ux * trailLen * 0.40 + px * headHalf * 1.15,
                cyp - uy * trailLen * 0.40 + py * headHalf * 1.15,
                cxp - ux * trailLen * 0.72 + px * headHalf * 0.25,
                cyp - uy * trailLen * 0.72 + py * headHalf * 0.25
            );
            ctx.quadraticCurveTo(
                cxp - ux * trailLen * 0.90,
                cyp - uy * trailLen * 0.90,
                tailX, tailY
            );
            ctx.quadraticCurveTo(
                cxp - ux * trailLen * 0.90,
                cyp - uy * trailLen * 0.90,
                cxp - ux * trailLen * 0.72 - px * headHalf * 0.25,
                cyp - uy * trailLen * 0.72 - py * headHalf * 0.25
            );
            ctx.quadraticCurveTo(
                cxp - ux * trailLen * 0.40 - px * headHalf * 1.15,
                cyp - uy * trailLen * 0.40 - py * headHalf * 1.15,
                cxp - px * headHalf, cyp - py * headHalf
            );
            ctx.closePath();
            ctx.fill();

            // ===== 3. 外焰光晕 =====
            const glowR = coreR * 2.6 * flick;
            const halo = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, glowR);
            halo.addColorStop(0,    'rgba(255, 245, 200, 0.90)');
            halo.addColorStop(0.30, 'rgba(255, 170, 45, 0.60)');
            halo.addColorStop(0.65, 'rgba(255, 90, 0, 0.25)');
            halo.addColorStop(1,    'rgba(120, 20, 0, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(cxp, cyp, glowR, 0, Math.PI * 2);
            ctx.fill();

            // ===== 4. 旋转火核（不规则火舌） =====
            ctx.save();
            ctx.translate(cxp, cyp);
            ctx.rotate(e.rot || 0);

            const outerR = coreR * flick;
            const outerGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, outerR * 1.3);
            outerGrad.addColorStop(0,   'rgba(255, 255, 215, 1)');
            outerGrad.addColorStop(0.5, 'rgba(255, 190, 60, 0.88)');
            outerGrad.addColorStop(1,   'rgba(255, 90, 0, 0)');
            ctx.fillStyle = outerGrad;
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                const wave = (Math.sin(now * 0.01 + i * 2.3) + 1) / 2;
                const len = outerR * (0.85 + wave * 0.45);
                const tx = Math.cos(a) * len;
                const ty = Math.sin(a) * len;
                if (i === 0) ctx.moveTo(tx, ty);
                else ctx.lineTo(tx, ty);
            }
            ctx.closePath();
            ctx.fill();

            // 内核白热
            const coreGrad = ctx.createRadialGradient(
                -coreR * 0.25, -coreR * 0.25, 1,
                0, 0, coreR * 0.7
            );
            coreGrad.addColorStop(0,   'rgba(255, 255, 255, 1)');
            coreGrad.addColorStop(0.6, 'rgba(255, 235, 130, 0.95)');
            coreGrad.addColorStop(1,   'rgba(255, 160, 30, 0)');
            ctx.fillStyle = coreGrad;
            ctx.beginPath();
            ctx.arc(0, 0, coreR * 0.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // ===== 5. 尾部火星 =====
            for (let i = 0; i < 2; i++) {
                const back = trailLen * (0.3 + Math.random() * 0.6);
                const side = (Math.random() - 0.5) * headHalf * 1.6;
                const sx = cxp - ux * back + px * side;
                const sy = cyp - uy * back + py * side;
                ctx.fillStyle = `rgba(255, ${170 + Math.random() * 70}, 60, ${0.35 + Math.random() * 0.4})`;
                ctx.beginPath();
                ctx.arc(sx, sy, 1 + Math.random() * 1.4, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        }

else if (e.type === 'lightning') {
    if (e.delay > 0) continue;
    const startX = e.startX, startY = e.startY;
    const endX = e.endX, endY = e.endY;

    if (!e.path) {
        e.path = [];
        buildLightningPath(startX, startY, endX, endY, 4, 30, e.boltWidth, e.boltWidth * 0.25, e.path);
    }

    let visibleY;
    if (e.progress <= 1) {
        visibleY = startY + (endY - startY) * e.progress;
    } else {
        visibleY = endY;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, Math.max(0, visibleY));
    ctx.clip();

    // ✅ 生长阶段 drawPath = 完整 path（和原版 100% 一致）
    // ✅ 淡出阶段 drawPath = 连续子集（从起点往终点逐段缩回），仍整条三行画
    let drawPath = e.path;
    if (e.progress >= 1.5) {
        const fadeProgress = Math.max(0, e.life);           // 1→0，由 life 控制速度
        const keepFrom = Math.floor((1 - fadeProgress) * e.path.length);
        drawPath = e.path.slice(keepFrom);
    }

    if (drawPath.length > 0) {
        drawLightningGlow(drawPath, 1.9, 'rgba(60, 140, 255, 0.15)');
        drawLightningGlow(drawPath, 0.75, 'rgba(140, 200, 255, 0.65)');
        drawLightningGlow(drawPath, 0.22, 'rgba(255, 255, 255, 1)');
    }

    // 头部光点（原样，生长阶段才画）
    if (e.progress <= 1) {
        const headR = e.boltWidth * 0.8;
        const headGrad = ctx.createRadialGradient(endX, visibleY, 0, endX, visibleY, headR);
        headGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        headGrad.addColorStop(0.4, 'rgba(180, 220, 255, 0.9)');
        headGrad.addColorStop(1, 'rgba(80, 160, 255, 0)');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(endX, visibleY, headR, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();

    // 余辉淡出（原样保留，用 drawPath）
    if (e.progress >= 1.5) {
        const remainPath = drawPath.length > 0 ? drawPath : e.path;
        ctx.save();
        ctx.globalAlpha = Math.max(0, e.life);
        drawLightningGlow(remainPath, 0.5, 'rgba(200, 230, 255, 0.8)');
        ctx.restore();
    }
}
else if (e.type === 'lightningSpark') {
    ctx.fillStyle = `rgba(200, 230, 255, ${e.life})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size * e.life, 0, Math.PI * 2);
    ctx.fill();
}
                else if (e.type === 'shockwaveArc') {
                        const lvl = Math.min(10, Math.max(1, e.level || 1));
            const sc = SHOCKWAVE_COLORS[lvl - 1];


            const t = Math.min(1, e.progress);
            const fade = e.progress <= 1
                ? 1
                : Math.max(0, 1 - (e.progress - 1) / 0.15);

            const headWy = 1 - (1 - e.targetWy) * t;
            const pulse = 0.9 + Math.sin(performance.now() * 0.03) * 0.1;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            // ✅ 上凸月牙：外弧向上隆起，内弧只差一个厚度，两端自然收成尖角
            const drawCrescent = (wy, thickMul, alpha, bulgeMul, color, blur) => {
                if (wy > 1) return;

                const lp = worldToScreen(0, wy);
                const rp = worldToScreen(1, wy);
                if (!isFinite(lp.x) || !isFinite(rp.x)) return;

                const cxA = (lp.x + rp.x) / 2;
                const half = Math.abs(rp.x - lp.x) / 2;
                const y = lp.y;

               const thick = Math.max(3, 20 * lp.scale * thickMul * pulse);
                const bulge = half * 0.32 * bulgeMul;   // 上凸高度（整体更大）

                const innerBulge = bulge - thick;       // 内弧比外弧低一个厚度

                const path = new Path2D();
                path.moveTo(lp.x, y);
                // 外弧：控制点向上（屏幕 y 减小），中点上浮约 bulge
                path.quadraticCurveTo(cxA, y - 2 * bulge, rp.x, rp.y);
                // 内弧：略低一点，收回到起点，形成月牙
                path.quadraticCurveTo(cxA, y - 2 * innerBulge, lp.x, y);
                path.closePath();

                ctx.globalAlpha = fade * alpha;
                ctx.fillStyle = color;
                ctx.shadowColor = color;
                ctx.shadowBlur = blur;
                ctx.fill(path);
            };

            // 主波：外层辉光 → 中层 → 白色亮芯（发光范围加大）
            drawCrescent(headWy, 3.0, 1.00, 1.12, sc.glow, 28);
            drawCrescent(headWy, 1.7, 0.90, 1.04, sc.mid, 20);
            drawCrescent(headWy, 0.6, 1.00, 1.00, sc.core, 12);

            // 后方拖影（两道更淡的月牙）
            drawCrescent(headWy + 0.05, 1.6, 0.45, 1.00, sc.glow, 18);
            drawCrescent(headWy + 0.10, 1.1, 0.22, 1.00, sc.glow, 14);


            ctx.restore();
        }


else if (e.type === 'wave') {
            // ===== 按等级取配色 =====
            const lv = Math.min(4, Math.max(1, e.level || gameData.waveDuration || 1));
            const lc = LASER_COLORS[lv - 1];

            // ===== 位置与方向 =====
            const targetP = worldToScreen(e.targetWX, e.targetWY);
            const startX = e.startX ?? cannon.x;
            const startY = e.startY ?? cannon.y;

            const moveP = Math.min(1, e.progress);
            const fade = e.progress <= 1
                ? 1
                : Math.max(0, 1 - (e.progress - 1) / 0.6);

            const headX = startX + (targetP.x - startX) * moveP;
            const headY = startY + (targetP.y - startY) * moveP;

            const beamLen = Math.hypot(headX - startX, headY - startY);
                        if (beamLen < 1) continue;


            const angleBeam = Math.atan2(headY - startY, headX - startX);
            const now = performance.now();
            const pulse = 0.9 + Math.sin(now * 0.02) * 0.12;

            // 等级越高，光束略微更粗
            const coreW = Math.max(
                1.6,
                (e.thickness || 22) * 0.22 * pulse * (0.9 + lv * 0.08)
            );
            const endScale = targetP.scale;

            ctx.save();
            ctx.translate(startX, startY);
            ctx.rotate(angleBeam);
            ctx.globalAlpha = fade;
            ctx.lineCap = 'round';

            const drawBeam = (w, color, blur) => {
                const wEnd = Math.max(0.6, w * endScale);
                ctx.fillStyle = color;
                ctx.shadowColor = color;
                ctx.shadowBlur = blur;
                ctx.beginPath();
                ctx.moveTo(0, -w / 2);
                ctx.lineTo(beamLen, -wEnd / 2);
                ctx.lineTo(beamLen, wEnd / 2);
                ctx.lineTo(0, w / 2);
                ctx.closePath();
                ctx.fill();
            };

            ctx.globalCompositeOperation = 'lighter';
            drawBeam(coreW * 4.5, lc.outer, 18);
            drawBeam(coreW * 2.2, lc.mid, 12);
            drawBeam(coreW * 1.1, lc.inner, 8);
            drawBeam(coreW * 0.5, 'rgba(255, 255, 255, 0.95)', 6);

            // 中心白线
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = Math.max(1, coreW * 0.16);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(beamLen, 0);
            ctx.stroke();

            // 流动能量短线（跟随等级颜色）
            const dashCount = 3;
            for (let i = 0; i < dashCount; i++) {
                const tPos = ((now * 0.0012 + i / dashCount) % 1);
                const dx = beamLen * tPos;
                const dw = Math.max(6, beamLen * 0.08);
                ctx.strokeStyle = `rgba(${lc.light}, ${0.5 * fade})`;
                ctx.lineWidth = coreW * 0.35;
                ctx.beginPath();
                ctx.moveTo(dx, 0);
                ctx.lineTo(Math.min(beamLen, dx + dw), 0);
                ctx.stroke();
            }

            // 炮口能量点
            const muzzleR = coreW * 3.2;
            const mg = ctx.createRadialGradient(0, 0, 0, 0, 0, muzzleR);
            mg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
            mg.addColorStop(0.35, `rgba(${lc.light}, 0.65)`);
            mg.addColorStop(1, `rgba(${lc.light}, 0)`);
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(0, 0, muzzleR, 0, Math.PI * 2);
            ctx.fill();

            // 命中点爆点
            const hitR = coreW * 4 * pulse;
            const hg = ctx.createRadialGradient(beamLen, 0, 0, beamLen, 0, hitR);
            hg.addColorStop(0, 'rgba(255, 255, 255, 1)');
            hg.addColorStop(0.3, `rgba(${lc.light}, 0.8)`);
            hg.addColorStop(0.7, `rgba(${lc.light}, 0.35)`);
            hg.addColorStop(1, `rgba(${lc.light}, 0)`);
            ctx.fillStyle = hg;
            ctx.beginPath();
            ctx.arc(beamLen, 0, hitR, 0, Math.PI * 2);
            ctx.fill();

            // 命中点十字光斑
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.75 * fade})`;
            ctx.lineWidth = Math.max(1, coreW * 0.3);
            const crossLen = hitR * 1.1;
            ctx.beginPath();
            ctx.moveTo(beamLen - crossLen, 0);
            ctx.lineTo(beamLen + crossLen * 0.5, 0);
            ctx.moveTo(beamLen, -crossLen * 0.5);
            ctx.lineTo(beamLen, crossLen * 0.5);
            ctx.stroke();

            ctx.restore();
        }


else if (e.type === 'waveBurst') {
    // ✅ 横版青蓝爆发：一个横向拉伸的光带
    const w = (e.waveWidth || 40) * (1.4 - e.life);
    const h = w * 0.4; // 高度比宽度小
    const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, w * 0.6);
    grad.addColorStop(0,   `rgba(255, 255, 255, ${e.life})`);
    grad.addColorStop(0.4, `rgba(180, 250, 255, ${e.life})`);
    grad.addColorStop(0.8, `rgba(80, 220, 255, ${e.life * 0.6})`);
    grad.addColorStop(1,   `rgba(40, 160, 220, 0)`);

    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(1, h / w); // ✅ 压扁成横版
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, w, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
else if (e.type === 'waveSpark') {
    ctx.fillStyle = `rgba(160, 240, 255, ${e.life})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size * e.life, 0, Math.PI * 2);
    ctx.fill();
}
        else if (e.type === 'boom') {
            ctx.fillStyle = `rgba(255, 100, 0, ${e.life})`;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.radius * (1.5 - e.life), 0, Math.PI * 2);
            ctx.fill();
        }
        else if (e.type === 'boomBig') {
            const r = e.radius * (1.5 - e.life);
            const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r);
            grad.addColorStop(0,   `rgba(255, 255, 220, ${e.life})`);
            grad.addColorStop(0.3, `rgba(255, 200, 50,  ${e.life})`);
            grad.addColorStop(0.6, `rgba(255, 100, 0,   ${e.life * 0.8})`);
            grad.addColorStop(1,   `rgba(100, 30, 0,    0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (e.type === 'shockwave') {
            ctx.strokeStyle = `rgba(255, 255, 200, ${e.life * 0.2})`;
            ctx.lineWidth = 3 * e.life;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
            ctx.stroke();
        }
        else if (e.type === 'spark') {
    // ✅ 岩石碎屑：灰白偏暖（用预生成的 rand，避免每帧 Math.random 导致闪烁）
    const g = 160 + (e.rand || 0) * 60;
    ctx.fillStyle = `rgba(${g}, ${g}, ${g - 10}, ${e.life})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size * e.life, 0, Math.PI * 2);
    ctx.fill();
}
        else if (e.type === 'smoke') {
    ctx.fillStyle = `rgba(107, 113, 107, ${e.life * 0.22})`;  // ✅ 岩石灰绿
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
}
        else if (e.type === 'skill') {
            ctx.strokeStyle = `rgba(120, 180, 255, ${e.life * 0.6})`;
            ctx.lineWidth = 2 * e.life;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // ------------------------------------------------
    // 第二轮：骷髅 / 文字（永远在最上层，避免被爆炸盖住闪烁）
    // ------------------------------------------------
        // ✅ 离屏骷髅位图：整个游戏只创建一次，且放在循环外
    if (!window._skullOffscreenCanvas) {
        const osc = document.createElement('canvas');
        osc.width = 120;
        osc.height = 120;
        const octx = osc.getContext('2d');
        octx.font = '96px Arial';
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText('💀', 60, 60);
        window._skullOffscreenCanvas = osc;
    }

    for (let e of effects) {
if (e.type === 'skull') {
    if (e._dead) continue;
    if (e.life <= 0.05) continue;

    ctx.save();
    ctx.globalAlpha = Math.min(1, e.life * 1.1);
    const s = e.size;
    const scaleCoef = 1.35; // ✅ 调这个，越大骷髅越大，1.0原始大小
    ctx.translate(e.x, e.y);
    ctx.drawImage(
        window._skullOffscreenCanvas,
        0, 0, 120, 120,
        -(s * scaleCoef) / 2, -(s * scaleCoef) / 2,
        s * scaleCoef,
        s * scaleCoef
    );
    ctx.restore();
}

        else if (e.type === 'text') {
    if (e.life <= 0.05) continue;
    const currentSize = e.size * (0.8 + 0.2 * e.life);
    ctx.save();
    ctx.globalAlpha = Math.min(1, e.life * 1.1);

    // ✅ 先测量文字宽度
    ctx.font = `bold ${currentSize}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(e.content).width;

    // ✅ 圆底半径按文字宽度动态算（半宽 + padding）
    const circleR = Math.max(currentSize * 0.8, textW * 0.55 + currentSize * 0.15);

    // 浅灰圆底
    ctx.fillStyle = '#E8EBE6';
    ctx.beginPath();
    ctx.arc(e.x, e.y, circleR, 0, Math.PI * 2);
    ctx.fill();

    // 深灰文字
    ctx.fillStyle = '#4D5A66';
    ctx.fillText(e.content, e.x, e.y);

    ctx.restore();
}
    }

    // ===== 9. 炮轰冷却环 =====
if (gameData.cannonCdTimer > 0) {
    const pct = gameData.cannonCdTimer / gameData.cannonCdMax;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * (1 - pct);

    ctx.save();
    ctx.lineCap = 'round';

    // 外层光晕（宽、淡）
    ctx.beginPath();
    ctx.arc(cannon.x, cannon.y, 22, startAngle, endAngle);
    ctx.strokeStyle = 'rgba(255, 150, 0, 0.25)';
    ctx.lineWidth = 14;
    ctx.shadowColor = 'rgba(255, 170, 40, 0.9)';
    ctx.shadowBlur = 14;
    ctx.stroke();

    // 中层主光
    ctx.beginPath();
    ctx.arc(cannon.x, cannon.y, 24, startAngle, endAngle);
    ctx.strokeStyle = 'rgba(255, 180, 60, 0.6)';
    ctx.lineWidth = 4;
    ctx.shadowBlur = 18;
    ctx.stroke();

    // 内层亮芯
    ctx.beginPath();
    ctx.arc(cannon.x, cannon.y, 24, startAngle, endAngle);
    ctx.strokeStyle = 'rgba(255, 235, 180, 0.95)';
    ctx.lineWidth = 1.6;
    ctx.shadowBlur = 10;
    ctx.stroke();

    ctx.restore();
}



    // ===== 10. 炮台底座（最后画，盖住一切从后飞来的子弹） =====
     if (cannonBaseReady) {
        // ✅ 炮台底座方形图（改 baseSize 可调大小）
        const baseSize = 50;
        ctx.drawImage(
            cannonBaseImg,
            cannon.x - baseSize / 2,
            cannon.y - baseSize / 2,
            baseSize,
            baseSize
        );
    } else {
        // 图片未加载时保留原来的圆形底座兜底
        const baseGrad = ctx.createRadialGradient(
            cannon.x - 6, cannon.y - 6, 4,
            cannon.x, cannon.y, 18
        );
        baseGrad.addColorStop(0,   '#A8B8C8');
        baseGrad.addColorStop(0.4, '#7C8B99');
        baseGrad.addColorStop(1,   '#4D5A66');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.arc(cannon.x, cannon.y, 18, 0, Math.PI * 2);
        ctx.fill();

        // 底座内圈
        const innerGrad = ctx.createRadialGradient(
            cannon.x - 4, cannon.y - 4, 2,
            cannon.x, cannon.y, 13
        );
        innerGrad.addColorStop(0,   '#C8D6E0');
        innerGrad.addColorStop(0.5, '#8C9BA8');
        innerGrad.addColorStop(1,   '#5A6670');
        ctx.fillStyle = innerGrad;
        ctx.beginPath();
        ctx.arc(cannon.x, cannon.y, 13, 0, Math.PI * 2);
        ctx.fill();

        // 高光点
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(cannon.x - 6, cannon.y - 6, 3, 0, Math.PI * 2);
        ctx.fill();
    }


    // ===== 11. 炮管（近大远小的透视，橙色金属 + 深棕描边） =====
    ctx.save();
    ctx.translate(cannon.x, cannon.y);
    ctx.rotate(cannon.angle);

    const barrelX = 10;      // 炮管起点（离炮台中心）
    const barrelLen = 34;    // 炮管长度
    const barrelW = 12;      // 炮管根部宽度
    const halfW = barrelW / 2;
    const farHalf = halfW * 0.88;   // 炮口半宽（0.78 = 收窄程度，可调）

    // 炮管任意位置的半宽（线性收窄）
    const halfAt = (x) => {
        const t = (x - barrelX) / barrelLen;
        return halfW + (farHalf - halfW) * t;
    };

    // 炮管投影
    const shadowOff = 4;
    ctx.fillStyle = 'rgba(60, 30, 20, 0.22)';
    ctx.beginPath();
    ctx.moveTo(barrelX + 1, -halfW + shadowOff);
    ctx.lineTo(barrelX + barrelLen, -farHalf + shadowOff);
    ctx.lineTo(barrelX + barrelLen, farHalf + shadowOff);
    ctx.lineTo(barrelX + 1, halfW + shadowOff);
    ctx.closePath();
    ctx.fill();

    // 炮管主体（梯形，上亮下暗，暖橙色金属）
    const barrelGrad = ctx.createLinearGradient(0, -halfW, 0, halfW);
    barrelGrad.addColorStop(0,    '#FFC182');
    barrelGrad.addColorStop(0.35, '#F29A50');
    barrelGrad.addColorStop(0.75, '#D9702F');
    barrelGrad.addColorStop(1,    '#8F4626');
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.moveTo(barrelX, -halfW);
    ctx.lineTo(barrelX + barrelLen, -farHalf);
    ctx.lineTo(barrelX + barrelLen, farHalf);
    ctx.lineTo(barrelX, halfW);
    ctx.closePath();
    ctx.fill();

    // 深棕描边
    ctx.strokeStyle = '#5A3227';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 顶部高光条（同样收窄）
    const hiX1 = barrelX + 4;
    const hiX2 = barrelX + barrelLen - 6;
    const hiY1 = -halfAt(hiX1) + 2;
    const hiY2 = -halfAt(hiX2) + 2;
    ctx.fillStyle = 'rgba(255, 235, 200, 0.55)';
    ctx.beginPath();
    ctx.moveTo(hiX1, hiY1);
    ctx.lineTo(hiX2, hiY2);
    ctx.lineTo(hiX2, hiY2 + 2);
    ctx.lineTo(hiX1, hiY1 + 2);
    ctx.closePath();
    ctx.fill();

    // 炮管中段加固环（深棕）
    const ringW = 3;
    const ringX = barrelX + barrelLen * 0.55;
    const ringX2 = ringX + ringW;
    ctx.fillStyle = '#5A3227';
    ctx.beginPath();
    ctx.moveTo(ringX, -halfAt(ringX));
    ctx.lineTo(ringX2, -halfAt(ringX2));
    ctx.lineTo(ringX2, halfAt(ringX2));
    ctx.lineTo(ringX, halfAt(ringX));
    ctx.closePath();
    ctx.fill();

    // 炮口（末端深棕，内圈暗橙）
    const muzzleW = 4;
    const muzzleX = barrelX + barrelLen - muzzleW;
    ctx.fillStyle = '#5A3227';
    ctx.beginPath();
    ctx.moveTo(muzzleX, -halfAt(muzzleX));
    ctx.lineTo(barrelX + barrelLen, -farHalf);
    ctx.lineTo(barrelX + barrelLen, farHalf);
    ctx.lineTo(muzzleX, halfAt(muzzleX));
    ctx.closePath();
    ctx.fill();

    // 炮口内圈（同步收窄）
    const inX1 = muzzleX + 1;
    const inX2 = barrelX + barrelLen;
    const inHalf1 = halfAt(inX1) - 2.5;
    const inHalf2 = farHalf - 2.5;
    if (inHalf1 > 0 && inHalf2 > 0) {
        ctx.fillStyle = '#C96A34';
        ctx.beginPath();
        ctx.moveTo(inX1, -inHalf1);
        ctx.lineTo(inX2, -inHalf2);
        ctx.lineTo(inX2, inHalf2);
        ctx.lineTo(inX1, inHalf1);
        ctx.closePath();
        ctx.fill();
    }

    // 铆钉（与底座螺丝呼应）
    ctx.fillStyle = '#7A4030';
    [barrelX + 7, barrelX + barrelLen * 0.3].forEach(bx => {
        ctx.beginPath();
        ctx.arc(bx, 0, 1.4, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.restore();

drawCannonHealBubbles();
drawCannonDamageBubbles();

}

    // ==================== 15. 事件绑定 ====================
document.getElementById('btnRestartWin').addEventListener('click', () => {
    gameWrapper.remove();
    gameData.gameOver = true; // 停止游戏循环
    window._zombieGameRunning = false;
if (window._zombieGameRafId) cancelAnimationFrame(window._zombieGameRafId);
gameData._pendingTimeouts.forEach(clearTimeout);
gameData._pendingTimeouts = [];
destroyBGM();
clearInterval(syncDataTimer);

    // ✅ 解绑全局监听并断开引用，否则 canvas / gameData 被闭包长期持有
    if (window._zombieResizeHandler) {
        window.removeEventListener('resize', window._zombieResizeHandler);
        window._zombieResizeHandler = null;
    }
    if (window._zombieSkillCloseHandler) {
        document.removeEventListener('click', window._zombieSkillCloseHandler);
        window._zombieSkillCloseHandler = null;
    }
    if (window._zombieAutoBgmHandler) {
        document.removeEventListener('pointerdown', window._zombieAutoBgmHandler);
        document.removeEventListener('touchstart', window._zombieAutoBgmHandler);
        document.removeEventListener('keydown', window._zombieAutoBgmHandler);
        window._zombieAutoBgmHandler = null;
    }

    
    // 如果当前有打开着的笔记列表或者需要刷新，可以调用 App 的方法
    if (window.App && window.App.renderNotesList) {
        window.App.renderNotesList();
    }
});    document.getElementById('btnShowWrong').addEventListener('click', () => {
        renderWrongList();
        wrongModal.style.display = 'flex';
    });
    document.getElementById('btnCloseWrong').addEventListener('click', () => {
        wrongModal.style.display = 'none';
    });
    
    // 在 initZombieGame 的末尾加一个定时器
const syncDataTimer = setInterval(() => {
    if (!gameWrapper.parentNode) {
        clearInterval(syncDataTimer);
        return;
    }
    if (window.App) {
        const s = String(App.totalScore || 0);
        const t = String(App.lotteryTicketBalance || 0);
        if (gameScoreValue && gameScoreValue.textContent !== s) gameScoreValue.textContent = s;
        if (gameTicketValue && gameTicketValue.textContent !== t) gameTicketValue.textContent = t;
    }
}, 1000);

function exitGameHandler(){
    // 直接执行退出逻辑，移除showCustomConfirmDialog确认弹窗
    gameData.paused = true;
    gameData.gameOver = true;
    window._zombieGameRunning = false;
    if (window._zombieGameRafId) cancelAnimationFrame(window._zombieGameRafId);
    gameData._pendingTimeouts.forEach(clearTimeout);
    gameData._pendingTimeouts = [];
    destroyBGM();
    clearInterval(syncDataTimer);

    // ===== ✅ 计算结算数据 =====
    let s = gameData.quizStats;
    let totalAnswered = gameData.quizAnswered || 0;
    let correctCount = Math.max(0, totalAnswered - (s.wrong || 0));
    let rate = totalAnswered > 0 ? Math.round(correctCount / totalAnswered * 100) : 0;

    // ===== ✅ 填充结算弹窗 =====
    victoryStats.innerHTML =
        `📝 答题总数：<b>${totalAnswered}</b><br>` +
        `✅ 答对：<b>${correctCount}</b> 题<br>` +
        `❌ 答错：<b>${s.wrong}</b> 题<br>` +
        `🎯 正确率：<b>${rate}%</b><br>`;

    // 错题按钮状态
    const btnShowWrong = document.getElementById('btnShowWrong');
    if (btnShowWrong) {
        if (gameData.wrongAnswers.length === 0) {
            btnShowWrong.disabled = true;
            btnShowWrong.style.opacity = '0.5';
            btnShowWrong.style.cursor = 'not-allowed';
            btnShowWrong.innerText = '无错题';
        } else {
            btnShowWrong.disabled = false;
            btnShowWrong.style.opacity = '1';
            btnShowWrong.style.cursor = 'pointer';
            btnShowWrong.innerText = '查看错题';
        }
    }

    // ✅ 显示结算弹窗
    victoryModal.style.display = 'flex';
}
// 绑定到你现在真实的按钮 id btnQuitGame，先解绑防止重复绑定内存泄漏
const quitBtn = document.getElementById('btnQuitGame');
if(quitBtn){
    quitBtn.removeEventListener('click', exitGameHandler);
    quitBtn.addEventListener('click', exitGameHandler);
}


// ==================== 技能等级下拉面板 ====================
let _skillPanelWasPaused = false; // 记录打开面板前的暂停状态，避免误恢复原有暂停
// ✅ 镭射等级 → 持续秒数：1级1秒 → 10级3.25秒（每级 +0.25）
const WAVE_DURATIONS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25];
// 雷击 1~10 级配置：索引 = 等级-1
const LIGHTNING_BOLTS = [1, 2, 3, 4, 4, 4, 4, 4, 4, 4]; // 每级雷道数
const LIGHTNING_KILLS = [1, 1, 1, 1, 2, 3, 4, 5, 6, 7]; // 每道秒怪数

// 炮轰 1~10 级配置：索引 = 等级-1
const CANNON_KILLS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; // 每级秒怪数

// 根据 lightningLevel 刷新雷击的两道数值（fireLightningSkill / handleLightningHit 直接读这两个字段）
function applyLightningLevel() {
  const idx = Math.max(0, Math.min(9, (gameData.lightningLevel || 1) - 1));
  gameData.lightningCount = LIGHTNING_BOLTS[idx];
  gameData.lightningPerKill = LIGHTNING_KILLS[idx];
}
// 根据 cannonLevel 刷新炮轰秒怪数（fireCannonBlast / handleBlastHit 直接读 cannonKillCount）
function applyCannonLevel() {
    const idx = Math.max(0, Math.min(9, (gameData.cannonLevel || 1) - 1));
    gameData.cannonKillCount = CANNON_KILLS[idx];
}

// 是否有僵尸已经贴到近端、正在攻击炮台（对应 Zombie.update 里的 0.96 阈值）
function hasZombieAttackingCannon() {
    return zombies.some(z => !z.isDead && z.wy >= 0.96);
}



// 炮台回血冒泡
let cannonHealBubbles = [];

function spawnCannonHealBubble() {
    cannonHealBubbles.push({
        x: cannon.x + (Math.random() - 0.5) * 30,
        y: cannon.y - 35,
        startTime: performance.now(),
        duration: 800
    });
}

// 脱离贴脸攻击后，每 0.5 秒恢复 1 点，直到满血
function updateCannonRegen() {
    const now = performance.now();

    const shouldWait =
        gameData.gameOver ||
        gameData.gameWon ||
        gameData.paused ||
        hasZombieAttackingCannon() ||
        gameData.wallHp >= gameData.wallMaxHp;

    // 贴脸攻击、暂停或满血时，重新计算下一次回血时间
    if (shouldWait) {
        gameData.cannonRegenNextAt = now + 500;
        return;
    }

    if (!gameData.cannonRegenNextAt) {
        gameData.cannonRegenNextAt = now + 500;
        return;
    }

    if (now < gameData.cannonRegenNextAt) return;

    gameData.wallHp = Math.min(
        gameData.wallMaxHp,
        gameData.wallHp + 1
    );

    gameData.cannonRegenNextAt = now + 500;

    updateWallUI();
    spawnCannonHealBubble();
}

// 在炮台位置绘制“+1”上升冒泡
const cannonDamageBubbles = [];

function drawCannonDamageBubbles() {
  for (let i = cannonDamageBubbles.length - 1; i >= 0; i--) {
    const b = cannonDamageBubbles[i];

    b.y -= 0.6;
    b.life--;

    if (b.life <= 0) {
      cannonDamageBubbles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life / 15);
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('草-1', b.x, b.y);
    ctx.restore();
  }
}

function drawCannonHealBubbles() {

    const now = performance.now();

    cannonHealBubbles = cannonHealBubbles.filter(
        bubble => now - bubble.startTime < bubble.duration
    );

    for (const bubble of cannonHealBubbles) {
        const progress =
            (now - bubble.startTime) / bubble.duration;

        ctx.save();
        ctx.globalAlpha = 1 - progress;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(20, 70, 30, 0.75)';
        ctx.fillStyle = '#96BA56';

        const drawY = bubble.y - progress * 38;

        ctx.strokeText('草+1', bubble.x, drawY);
        ctx.fillText('草+1', bubble.x, drawY);
        ctx.restore();
    }
}


function renderSkillList() {
    const content = document.getElementById('skillListContent');
    if (!content) return;

    // 射击等级：22帧(1级) 步长-2 → 4帧(10级)，等级 = (24 - 帧数) / 2
    const bulletFrame = gameData.cannonBulletMax ?? 22;
    const basicLevel = (24 - bulletFrame) / 2;
    const fireIntervalMs = Math.round(bulletFrame / 60 * 1000);

    // 炮轰等级：直接读真源 cannonLevel(1~10)
    const blastLevel = gameData.cannonLevel ?? 1;

    // 雷击等级：直接读真源 lightningLevel(1~10)；道数/每道秒怪读派生字段
    const lightningLevel = gameData.lightningLevel ?? 1;
    const lCount = gameData.lightningCount ?? 1;
    const lPer = gameData.lightningPerKill ?? 1;

    // 镭射等级：按 WAVE_DURATIONS 表反查(1~10)，秒数用原始值
    const _wIdx = WAVE_DURATIONS.indexOf(gameData.waveDuration);
    const waveLevel = _wIdx >= 0 ? _wIdx + 1 : 1;
    const wDur = gameData.waveDuration ?? 1;

    // 光波等级：直接读真源 shockwaveLevel(1~10)；shockPct = (1 - yPct) * 100
    const shockLevel = Math.min(10, Math.max(1, gameData.shockwaveLevel ?? 1));
    const shockPct = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95][shockLevel - 1];

    content.innerHTML =
        `<div>🔥 射击：Lv.${basicLevel} · 单发秒1只 · ${fireIntervalMs}ms连发</div>` +
        `<div>💥 炮轰：Lv.${blastLevel} · 范围秒${gameData.cannonKillCount ?? 3}只</div>` +
        `<div>⚡ 雷击：Lv.${lightningLevel} · 每道秒${lPer}只 · 共${lCount}道雷</div>` +
        `<div>🔆 镭射：Lv.${waveLevel} · 范围全秒 · 持续${wDur}秒</div>` +
        `<div>🌙 光波：Lv.${shockLevel} · ${shockPct}米内全秒</div>`;
}



function pauseGameBySkillPanel() {
    // 已结束/已胜利的局不处理
    if (gameData.gameOver || gameData.gameWon) return;
    // 记录打开面板前是否本来就暂停
    _skillPanelWasPaused = gameData.paused;
    if (!_skillPanelWasPaused) {
        gameData.paused = true;
    }
}

function resumeGameBySkillPanel() {
    // 只有暂停是本面板造成的，才恢复；原有暂停菜单保持暂停
    if (!_skillPanelWasPaused) {
        gameData.paused = false;
        // 重置答题计时，避免收起后立刻弹题
        gameData.lastQuizTime = Date.now();
    }
    _skillPanelWasPaused = false;
}

function toggleSkillDropdown(e) {
    const dropdown = document.getElementById('skillDropdown');
    if (!dropdown) return;
    e.stopPropagation();
    const isShow = dropdown.style.display === 'block';

    if (isShow) {
        // 收起：恢复游戏
        dropdown.style.display = 'none';
        resumeGameBySkillPanel();
    } else {
        // 展开：先渲染数据，再暂停游戏
        renderSkillList();
        dropdown.style.display = 'block';
        pauseGameBySkillPanel();
    }
}

function closeSkillDropdown() {
    const dropdown = document.getElementById('skillDropdown');
    if (!dropdown) return;
    if (dropdown.style.display === 'block') {
        dropdown.style.display = 'none';
        resumeGameBySkillPanel();
    }
}

// 绑定按钮事件（先解绑防重复监听，规避内存泄漏）
const skillBtn = document.getElementById('btnSkillPanel');
const skillDropdown = document.getElementById('skillDropdown');
if (skillBtn) {
    skillBtn.removeEventListener('click', toggleSkillDropdown);
    skillBtn.addEventListener('click', toggleSkillDropdown);
}
// 点击面板内部不关闭，点击空白处自动收起
if (skillDropdown) {
    skillDropdown.addEventListener('click', (e) => e.stopPropagation());
}
if (window._zombieSkillCloseHandler) {
    document.removeEventListener('click', window._zombieSkillCloseHandler);
}

window._zombieSkillCloseHandler = closeSkillDropdown;
document.addEventListener('click', window._zombieSkillCloseHandler);



// ==================== 16. 启动 ====================
resetGame();
// ✅ 开局默认暂停，等玩家点"继续游戏"
gameData.paused = true;
gameData.quizActive = false;
gameData.lastQuizTime = 0;


// ✅ 暂停按钮初始显示"播放"图标，并自动打开暂停菜单
const pauseBtn = document.getElementById('btnPauseGame');
if (pauseBtn) pauseBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><polygon points="5,3 19,12 5,21"></polygon></svg>';
setTimeout(() => {
    document.getElementById('pauseMenuModal').classList.add('show');
    syncPauseMenuButtons();
}, 100);   // 等容器淡入后弹菜单


// ✅ 新增：预加载游戏题库里的所有图片
(function preloadPhoneticImages() {
    if (!window.ImageManager) return;
    const map = window.symbolToImageMap;
    if (!map) return;

    const paths = new Set();
    Object.values(map).forEach(num => {
        paths.add(`images/image${num}.png`);
    });

    console.log(`🖼️ 预加载音标解析图 ${paths.size} 张`);
    const arr = Array.from(paths);
    let i = 0;
    function next() {
        if (i >= arr.length) return;
        const batch = arr.slice(i, i + 5);
        Promise.all(batch.map(p => ImageManager.getImageUrl(p).catch(() => null)))
            .then(() => {
                i += 5;
                if (i < arr.length) setTimeout(next, 50);
            });
    }
    next();
})();
    


    
    requestAnimationFrame(gameLoop);
// 在 initZombieGame 末尾启动
window._zombieGameRunning = true;
    
}