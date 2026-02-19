import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  RefreshCw, Trophy, Coins, Info, ArrowLeft, ArrowRight, Play, 
  Lightbulb, ShoppingBag, X, Lock, Sparkles, Users, MessageCircle, 
  Crown, Send, Plus, LogIn, UserPlus, Volume2, VolumeX, RotateCw
} from 'lucide-react';
import { LEVELS, ABOUT_URL, HINT_COST } from './constants';
import { GameState, Alliance, ChatMessage } from './types';
import WordGrid from './components/WordGrid';
import LetterCircle from './components/LetterCircle';
import Confetti from 'canvas-confetti';
import { v4 as uuidv4 } from 'uuid';

// کامپوننت ساده AllianceChat
const AllianceChat: React.FC<{
  allianceId: string;
  allianceName: string;
  username: string;
  userId: string;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onClose: () => void;
  members: any[];
}> = ({ allianceName, onClose, messages, onSendMessage }) => {
  const [newMessage, setNewMessage] = useState('');

  const handleSend = () => {
    if (newMessage.trim()) {
      onSendMessage(newMessage);
      setNewMessage('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl w-full max-w-2xl h-[70vh] flex flex-col">
        <div className="bg-amber-600 text-white p-4 flex justify-between items-center rounded-t-3xl">
          <h3 className="font-bold">چت {allianceName}</h3>
          <button onClick={onClose} className="p-1">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {messages.map((msg, i) => (
            <div key={i} className="bg-amber-100 p-2 rounded-xl">
              <strong>{msg.senderName}:</strong> {msg.text}
            </div>
          ))}
        </div>
        <div className="p-4 border-t flex gap-2">
          <input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className="flex-1 p-2 border rounded-xl"
            placeholder="پیام..."
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          />
          <button onClick={handleSend} className="bg-amber-500 text-white px-4 py-2 rounded-xl">ارسال</button>
        </div>
      </div>
    </div>
  );
};

// صداهای بازی - با لینک‌های کوتاه و صحیح
const sounds = {
  click: new Audio('https://assets.mixkit.co/active_storage/sfx/275/275.wav'),
  correct: new Audio('https://assets.mixkit.co/active_storage/sfx/253/253.wav'),
  wrong: new Audio('https://public-assets.content-platform.envatousercontent.com/1dc6b6a9-ab90-4369-b337-16834c162273/c196df28-77e0-4fba-9ff2-799c8080c3cd/preview.m4a'),
  win: new Audio('https://assets.mixkit.co/active_storage/sfx/2019/2019.wav'),
  hint: new Audio('https://assets.mixkit.co/active_storage/sfx/600/600.wav')
};

// تنظیم حجم صداها
Object.values(sounds).forEach(sound => {
  sound.volume = 0.3;
});

const App: React.FC = () => {
  const [view, setView] = useState<'welcome' | 'levelSelect' | 'game' | 'shop' | 'alliances' | 'createAlliance' | 'joinAlliance'>('welcome');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  
  const [state, setState] = useState<GameState>(() => {
    const saved = localStorage.getItem('amirza-save-v4');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return {
          currentLevelIndex: 0,
          maxUnlockedLevel: 0,
          foundWords: [],
          currentGuess: '',
          coins: 200,
          isCompleted: false,
          revealedHints: {},
          isVip: false,
          allianceId: null,
          allianceName: '',
          username: 'بازیکن_' + Math.floor(Math.random() * 1000),
          allianceRank: 'member'
        };
      }
    }
    return {
      currentLevelIndex: 0,
      maxUnlockedLevel: 0,
      foundWords: [],
      currentGuess: '',
      coins: 200,
      isCompleted: false,
      revealedHints: {},
      isVip: false,
      allianceId: null,
      allianceName: '',
      username: 'بازیکن_' + Math.floor(Math.random() * 1000),
      allianceRank: 'member'
    };
  });

  const [showAbout, setShowAbout] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [alliances, setAlliances] = useState<Alliance[]>([
    {
      id: '1',
      name: 'شاهزاده‌ها',
      leader: 'امیر',
      leaderId: '1',
      members: [
        { id: '1', name: 'امیر', rank: 'leader', score: 1250, lastSeen: Date.now() },
        { id: '2', name: 'حسین', rank: 'member', score: 890, lastSeen: Date.now() },
      ],
      createdAt: Date.now() - 86400000,
      totalScore: 2140
    },
    {
      id: '2',
      name: 'پسرخوانده',
      leader: 'مهدی',
      leaderId: '3',
      members: [
        { id: '3', name: 'مهدی', rank: 'leader', score: 2100, lastSeen: Date.now() },
        { id: '4', name: 'علی', rank: 'member', score: 760, lastSeen: Date.now() },
      ],
      createdAt: Date.now() - 172800000,
      totalScore: 2860
    }
  ]);
  
  const currentLevel = LEVELS[state.currentLevelIndex];
  const currentAlliance = state.allianceId ? alliances.find(a => a.id === state.allianceId) || null : null;

  const playSound = (type: 'correct' | 'wrong' | 'win' | 'click' | 'hint') => {
    if (!soundEnabled) return;
    
    // قطع صدای قبلی
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current.currentTime = 0;
    }
    
    // پخش صدای جدید
    const sound = sounds[type];
    sound.play().catch(() => {});
    currentAudioRef.current = sound;
  };

  useEffect(() => {
    localStorage.setItem('amirza-save-v4', JSON.stringify(state));
  }, [state]);

  const handleGuessComplete = useCallback((guess: string) => {
    if (!guess || !currentLevel) return;
    playSound('click');
    
    if (currentLevel.words.includes(guess) && !state.foundWords.includes(guess)) {
      const newFoundWords = [...state.foundWords, guess];
      const isLevelComplete = newFoundWords.length === currentLevel.words.length;

      setState(prev => ({
        ...prev,
        foundWords: newFoundWords,
        coins: prev.coins + (guess.length * 5),
        isCompleted: isLevelComplete
      }));

      playSound('correct');

      if (isLevelComplete) {
        playSound('win');
        Confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#fbbf24', '#f59e0b', '#d97706']
        });
      }
    } else {
      playSound('wrong');
    }
  }, [currentLevel, state.foundWords]);

  const createAlliance = (name: string) => {
    if (state.coins < 500) {
      alert('برای ساخت اتحاد به ۵۰۰ سکه نیاز داری!');
      setView('shop');
      return;
    }
    playSound('click');

    const newAlliance: Alliance = {
      id: uuidv4(),
      name: name,
      leader: state.username || 'بازیکن',
      leaderId: localStorage.getItem('userId') || uuidv4(),
      members: [{
        id: localStorage.getItem('userId') || uuidv4(),
        name: state.username || 'بازیکن',
        rank: 'leader',
        score: 0,
        lastSeen: Date.now()
      }],
      createdAt: Date.now(),
      totalScore: 0
    };

    setAlliances(prev => [...prev, newAlliance]);
    setState(prev => ({
      ...prev,
      coins: prev.coins - 500,
      allianceId: newAlliance.id,
      allianceName: name,
      allianceRank: 'leader'
    }));

    setView('alliances');
  };

  const joinAlliance = (allianceId: string) => {
    const alliance = alliances.find(a => a.id === allianceId);
    setState(prev => ({
      ...prev,
      allianceId: allianceId,
      allianceName: alliance?.name || '',
      allianceRank: 'member'
    }));
    setView('alliances');
    playSound('click');
  };

  const sendMessage = (text: string) => {
    if (state.allianceId && state.username) {
      const message: ChatMessage = {
        id: uuidv4(),
        allianceId: state.allianceId,
        senderId: localStorage.getItem('userId') || '',
        senderName: state.username,
        text: text,
        timestamp: Date.now(),
        isMe: true
      };
      setMessages(prev => [...prev, message]);
      playSound('click');
    }
  };

  const useHint = () => {
    if (state.coins < HINT_COST) {
      setView('shop');
      return;
    }
    playSound('hint');

    const unfoundWords = currentLevel.words.filter(w => !state.foundWords.includes(w));
    if (unfoundWords.length === 0) return;

    let targetWord = '';
    let targetIndex = -1;

    for (const word of unfoundWords) {
      const hints = state.revealedHints[word] || [];
      if (!hints.includes(0)) {
        targetWord = word;
        targetIndex = 0;
        break;
      }
    }

    if (targetIndex === -1) {
      targetWord = unfoundWords[Math.floor(Math.random() * unfoundWords.length)];
      const hints = state.revealedHints[targetWord] || [];
      const available = [];
      for (let i = 0; i < targetWord.length; i++) {
        if (!hints.includes(i)) available.push(i);
      }
      if (available.length > 0) {
        targetIndex = available[Math.floor(Math.random() * available.length)];
      }
    }

    if (targetIndex !== -1) {
      setState(prev => ({
        ...prev,
        coins: prev.coins - HINT_COST,
        revealedHints: {
          ...prev.revealedHints,
          [targetWord]: [...(prev.revealedHints[targetWord] || []), targetIndex]
        }
      }));
    }
  };

  const nextLevel = () => {
    const nextIdx = state.currentLevelIndex + 1;
    if (nextIdx < LEVELS.length) {
      setState(prev => ({
        ...prev,
        currentLevelIndex: nextIdx,
        maxUnlockedLevel: Math.max(prev.maxUnlockedLevel, nextIdx),
        foundWords: [],
        isCompleted: false,
        revealedHints: {}
      }));
      playSound('click');
    }
  };

  const selectLevel = (index: number) => {
    if (index <= state.maxUnlockedLevel) {
      setState(prev => ({
        ...prev,
        currentLevelIndex: index,
        foundWords: [],
        isCompleted: false,
        revealedHints: {}
      }));
      setView('game');
      playSound('click');
    }
  };

  if (!currentLevel) return <div>در حال بارگذاری...</div>;

  // صفحه اصلی
  if (view === 'welcome') {
    return (
      <div className="flex flex-col h-screen max-w-md mx-auto bg-amber-50 relative overflow-hidden">
        <div className="pattern-bg"></div>
        <button onClick={() => setSoundEnabled(!soundEnabled)} className="absolute top-4 left-4 z-20 p-2 bg-amber-200 rounded-full">
          {soundEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
        </button>
        <div className="flex-1 flex flex-col items-center justify-center p-6 relative z-10">
          <div className="bg-amber-500 p-4 rounded-full mb-6 floating">
            <Trophy size={48} className="text-white" />
          </div>
          <h1 className="text-5xl font-black text-amber-800 mb-2 text-center">امیرزا</h1>
          <p className="text-xl text-amber-600 mb-4 text-center">با قابلیت اتحاد و چت</p>
          
          <div className="w-full space-y-3">
            <button onClick={() => setView('levelSelect')} className="w-full btn-gold text-white text-xl font-bold py-4 rounded-2xl flex items-center justify-center gap-2">
              <Play size={24} /> شروع بازی
            </button>
            <button onClick={() => setView('alliances')} className="w-full bg-amber-200 text-amber-800 font-bold py-4 rounded-2xl flex items-center justify-center gap-2">
              <Users size={24} /> اتحادها
            </button>
            <div className="flex gap-3">
              <button onClick={() => setView('shop')} className="flex-1 bg-amber-200 text-amber-800 font-bold py-3 rounded-xl flex items-center justify-center gap-2">
                <ShoppingBag size={20} /> فروشگاه
              </button>
              <button onClick={() => setShowAbout(true)} className="flex-1 bg-amber-200 text-amber-800 font-bold py-3 rounded-xl flex items-center justify-center gap-2">
                <Info size={20} /> درباره
              </button>
            </div>
          </div>
        </div>

        {showAbout && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-4 z-20">
            <div className="bg-white rounded-3xl p-6 max-w-sm relative">
              <button onClick={() => setShowAbout(false)} className="absolute left-2 top-2 p-1"><X size={24} /></button>
              <h3 className="text-2xl font-bold text-amber-800 mb-4 text-center">درباره امیرزا</h3>
              <p className="text-gray-700 mb-4 text-justify">بازی امیرزا با قابلیت اتحاد و چت. با ۵۰۰ سکه اتحاد خودتو بساز.</p>
              <button onClick={() => setShowAbout(false)} className="w-full btn-gold text-white py-3 rounded-xl font-bold">بستن</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // صفحه اتحادها
  if (view === 'alliances') {
    return (
      <div className="flex flex-col h-screen max-w-md mx-auto bg-amber-50">
        <header className="p-4 flex items-center justify-between bg-amber-600 text-white shadow-lg">
          <button onClick={() => setView('welcome')} className="p-2"><ArrowRight size={24} /></button>
          <h2 className="text-xl font-black">اتحادها</h2>
          <div className="flex items-center gap-1 bg-amber-700 px-3 py-1 rounded-full">
            <Coins size={18} /><span className="font-bold">{state.coins}</span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          {state.allianceId && (
            <div className="mb-6 bg-gradient-to-r from-amber-500 to-amber-600 p-4 rounded-2xl shadow-lg">
              <h3 className="text-white font-bold mb-2">اتحاد من</h3>
              <div className="bg-white/20 p-3 rounded-xl">
                <div className="flex items-center justify-between text-white">
                  <div className="flex items-center gap-2"><Users size={20} /><span className="font-bold">{state.allianceName}</span></div>
                  {state.allianceRank === 'leader' && <Crown size={20} className="text-yellow-300" />}
                </div>
                <button onClick={() => setShowChat(true)} className="mt-3 w-full bg-white text-amber-600 py-2 rounded-xl font-bold flex items-center justify-center gap-2">
                  <MessageCircle size={18} /> چت اتحاد
                </button>
              </div>
            </div>
          )}

          <h3 className="font-bold text-amber-800 mb-3">اتحادهای فعال</h3>
          <div className="space-y-3">
            {alliances.map(alliance => (
              <div key={alliance.id} className="bg-white p-4 rounded-2xl shadow-md border-2 border-amber-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2"><Users size={20} className="text-amber-600" /><h4 className="font-bold text-lg">{alliance.name}</h4></div>
                  <span className="text-sm bg-amber-100 px-2 py-1 rounded-full">{alliance.members.length} عضو</span>
                </div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1"><Crown size={16} className="text-amber-500" /><span className="text-sm">{alliance.leader}</span></div>
                  <span className="font-bold text-amber-600">{alliance.totalScore} امتیاز</span>
                </div>
                {!state.allianceId && (
                  <button onClick={() => joinAlliance(alliance.id)} className="w-full bg-amber-500 text-white py-2 rounded-xl font-bold flex items-center justify-center gap-2">
                    <UserPlus size={18} /> عضویت
                  </button>
                )}
              </div>
            ))}
          </div>

          {!state.allianceId && (
            <button onClick={() => setView('createAlliance')} className="mt-4 w-full bg-green-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2">
              <Plus size={20} /> ساخت اتحاد جدید (۵۰۰ سکه)
            </button>
          )}
        </div>

        {showChat && state.allianceId && (
          <AllianceChat
            allianceId={state.allianceId}
            allianceName={state.allianceName || ''}
            username={state.username || ''}
            userId={localStorage.getItem('userId') || ''}
            messages={messages}
            onSendMessage={sendMessage}
            onClose={() => setShowChat(false)}
            members={currentAlliance?.members || []}
          />
        )}
      </div>
    );
  }

  // صفحه ساخت اتحاد
  if (view === 'createAlliance') {
    const [allianceName, setAllianceName] = useState('');
    return (
      <div className="flex flex-col h-screen max-w-md mx-auto bg-amber-50">
        <header className="p-4 flex items-center justify-between bg-amber-600 text-white shadow-lg">
          <button onClick={() => setView('alliances')} className="p-2"><ArrowRight size={24} /></button>
          <h2 className="text-xl font-black">ساخت اتحاد</h2>
          <div className="w-10"></div>
        </header>
        <div className="flex-1 p-4">
          <div className="bg-white p-6 rounded-3xl shadow-lg">
            <p className="text-amber-600 mb-2">موجودی سکه: {state.coins}</p>
            <p className="text-red-500 mb-4">هزینه ساخت: ۵۰۰ سکه</p>
            <input type="text" value={allianceName} onChange={(e) => setAllianceName(e.target.value)} placeholder="نام اتحاد رو وارد کن..." className="w-full p-3 border-2 border-amber-200 rounded-xl mb-4" />
            <button onClick={() => { if (allianceName.trim()) createAlliance(allianceName); }} disabled={state.coins < 500 || !allianceName.trim()} className="w-full btn-gold text-white py-3 rounded-xl font-bold disabled:opacity-50">ساخت اتحاد</button>
          </div>
        </div>
      </div>
    );
  }

  // صفحه انتخاب مرحله
  if (view === 'levelSelect') {
    return (
      <div className="flex flex-col h-screen max-w-md mx-auto bg-amber-50 relative overflow-hidden">
        <header className="p-4 flex items-center justify-between bg-amber-600 text-white shadow-lg z-10">
          <button onClick={() => setView('welcome')} className="p-2"><ArrowRight size={24} /></button>
          <h2 className="text-xl font-black">انتخاب مرحله</h2>
          <div className="flex items-center gap-1 bg-amber-700 px-3 py-1 rounded-full"><Coins size={18} /><span className="font-bold">{state.coins}</span></div>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-4 gap-3">
            {LEVELS.map((level, index) => (
              <button key={level.id} onClick={() => selectLevel(index)} disabled={index > state.maxUnlockedLevel} className={`aspect-square rounded-2xl flex items-center justify-center text-2xl font-black ${index <= state.maxUnlockedLevel ? index === state.currentLevelIndex ? 'bg-amber-500 text-white ring-4 ring-amber-300' : 'bg-amber-400 text-white' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}>
                {index <= state.maxUnlockedLevel ? level.id : <Lock size={24} />}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // صفحه بازی
  if (view === 'game') {
    return (
      <div className="flex flex-col h-screen max-w-md mx-auto bg-amber-50">
        <header className="p-4 flex items-center justify-between bg-amber-600 text-white shadow-lg">
          <button onClick={() => setView('levelSelect')} className="p-2"><ArrowRight size={24} /></button>
          <h2 className="text-xl font-black">مرحله {currentLevel.id}</h2>
          <div className="flex items-center gap-2">
            <button onClick={() => setSoundEnabled(!soundEnabled)} className="p-1 bg-amber-700 rounded-full">{soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
            <div className="flex items-center gap-1 bg-amber-700 px-3 py-1 rounded-full"><Coins size={18} /><span className="font-bold">{state.coins}</span></div>
          </div>
        </header>

        {state.allianceId && (
          <div className="mx-4 mt-2">
            <button onClick={() => setShowChat(true)} className="w-full bg-purple-100 border-2 border-purple-300 p-2 rounded-xl text-purple-800 flex items-center justify-center gap-2">
              <MessageCircle size={18} /> <span>چت اتحاد {state.allianceName}</span>
            </button>
          </div>
        )}

        <div className="flex-1 flex flex-col p-4 overflow-auto">
          <div className="mb-8 mt-2">
            <WordGrid words={currentLevel.words} foundWords={state.foundWords} revealedHints={state.revealedHints} />
          </div>
          <div className="text-center mb-2 text-amber-600 text-sm flex items-center justify-center gap-2">
            <RotateCw size={16} className="animate-spin-slow" />
            <span>برای وصل کردن حروف، روی حرف اول بکشید</span>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-[300px]">
            <LetterCircle letters={currentLevel.letters} onGuessChange={(guess) => console.log('حدس فعلی:', guess)} onGuessComplete={handleGuessComplete} />
          </div>
          {state.isCompleted && (
            <div className="mt-4 bg-green-500 text-white p-4 rounded-2xl text-center shadow-lg">
              <p className="text-xl font-bold mb-2">🎉 آفرین! مرحله رو تموم کردی!</p>
              <button onClick={nextLevel} className="bg-white text-green-600 px-6 py-2 rounded-xl font-bold">مرحله بعد</button>
            </div>
          )}
        </div>

        <div className="p-4 bg-white border-t border-amber-200 flex justify-around">
          <button onClick={useHint} className="flex flex-col items-center text-amber-600"><Lightbulb size={24} /><span className="text-xs">راهنمایی ({HINT_COST})</span></button>
          <button onClick={() => setView('alliances')} className="flex flex-col items-center text-amber-600"><Users size={24} /><span className="text-xs">اتحاد</span></button>
          <button onClick={() => setView('shop')} className="flex flex-col items-center text-amber-600"><ShoppingBag size={24} /><span className="text-xs">فروشگاه</span></button>
        </div>

        {showChat && state.allianceId && (
          <AllianceChat
            allianceId={state.allianceId}
            allianceName={state.allianceName || ''}
            username={state.username || ''}
            userId={localStorage.getItem('userId') || ''}
            messages={messages}
            onSendMessage={sendMessage}
            onClose={() => setShowChat(false)}
            members={currentAlliance?.members || []}
          />
        )}
      </div>
    );
  }

  // فروشگاه
  if (view === 'shop') {
    return (
      <div className="flex flex-col h-screen max-w-md mx-auto bg-amber-50">
        <header className="p-4 flex items-center justify-between bg-amber-600 text-white shadow-lg">
          <button onClick={() => setView('game')} className="p-2"><ArrowRight size={24} /></button>
          <h2 className="text-xl font-black">فروشگاه</h2>
          <div className="flex items-center gap-1 bg-amber-700 px-3 py-1 rounded-full"><Coins size={18} /><span className="font-bold">{state.coins}</span></div>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-3">
            <div className="bg-white p-4 rounded-2xl shadow-md border-2 border-amber-200">
              <div className="flex items-center justify-between mb-3"><div><h3 className="font-bold text-lg">۱۰۰ سکه</h3><p className="text-sm text-gray-500">۱۰۰ تومان</p></div><Coins size={32} className="text-amber-500" /></div>
              <button onClick={() => { setState(prev => ({ ...prev, coins: prev.coins + 100 })); alert('۱۰۰ سکه اضافه شد!'); }} className="w-full bg-amber-500 text-white py-3 rounded-xl font-bold">خرید</button>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-md border-2 border-amber-200">
              <div className="flex items-center justify-between mb-3"><div><h3 className="font-bold text-lg">۵۰۰ سکه</h3><p className="text-sm text-gray-500">۵۰۰ تومان + ۵۰ جایزه</p></div><Coins size={32} className="text-amber-500" /></div>
              <button onClick={() => { setState(prev => ({ ...prev, coins: prev.coins + 550 })); alert('۵۵۰ سکه اضافه شد!'); }} className="w-full bg-amber-500 text-white py-3 rounded-xl font-bold">خرید</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default App;