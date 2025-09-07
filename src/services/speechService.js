// Web Speech API 语音控制服务
class SpeechService {
  constructor() {
    this.recognition = null;
    this.synthesis = window.speechSynthesis;
    this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    this.isListening = false;
    this.commands = new Map();
    this.onCommandReceived = null;
    this.onStatusChange = null;
    this.language = 'zh-CN';
    this.continuous = true;
    this.interimResults = true;
  }

  // 初始化语音识别
  init() {
    if (!this.isSupported) {
      throw new Error('此浏览器不支持语音识别功能');
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();
    
    this.recognition.continuous = this.continuous;
    this.recognition.interimResults = this.interimResults;
    this.recognition.lang = this.language;

    // 设置事件监听器
    this.recognition.onstart = () => {
      this.isListening = true;
      if (this.onStatusChange) {
        this.onStatusChange('listening');
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (this.onStatusChange) {
        this.onStatusChange('stopped');
      }
    };

    this.recognition.onerror = (event) => {
      this.isListening = false;
      if (this.onStatusChange) {
        this.onStatusChange('error', event.error);
      }
    };

    this.recognition.onresult = (event) => {
      this.handleSpeechResult(event);
    };

    // 注册默认命令
    this.registerDefaultCommands();
  }

  // 处理语音识别结果
  handleSpeechResult(event) {
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript;
      }
    }

    if (finalTranscript) {
      this.processCommand(finalTranscript.trim());
    }
  }

  // 处理语音命令
  processCommand(transcript) {
    console.log('识别到语音命令:', transcript);
    
    // 查找匹配的命令
    for (const [command, handler] of this.commands) {
      if (this.matchCommand(transcript, command)) {
        try {
          const result = handler(transcript);
          if (this.onCommandReceived) {
            this.onCommandReceived(command, transcript, result);
          }
          return result;
        } catch (error) {
          console.error('执行语音命令失败:', error);
          this.speak('命令执行失败');
        }
      }
    }

    // 如果没有匹配的命令，尝试智能解析
    this.handleIntelligentCommand(transcript);
  }

  // 匹配命令
  matchCommand(transcript, command) {
    const patterns = Array.isArray(command) ? command : [command];
    return patterns.some(pattern => {
      if (typeof pattern === 'string') {
        return transcript.includes(pattern);
      } else if (pattern instanceof RegExp) {
        return pattern.test(transcript);
      }
      return false;
    });
  }

  // 智能命令处理
  handleIntelligentCommand(transcript) {
    const lowerTranscript = transcript.toLowerCase();

    // 传感器查询命令
    if (lowerTranscript.includes('温度') || lowerTranscript.includes('湿度') || 
        lowerTranscript.includes('压力') || lowerTranscript.includes('电压')) {
      this.speak('正在查询传感器数据');
      if (this.onCommandReceived) {
        this.onCommandReceived('sensor_query', transcript, { type: 'sensor_query' });
      }
    }
    // 报警查询命令
    else if (lowerTranscript.includes('报警') || lowerTranscript.includes('异常')) {
      this.speak('正在查询报警信息');
      if (this.onCommandReceived) {
        this.onCommandReceived('alert_query', transcript, { type: 'alert_query' });
      }
    }
    // 系统状态查询
    else if (lowerTranscript.includes('状态') || lowerTranscript.includes('系统')) {
      this.speak('正在查询系统状态');
      if (this.onCommandReceived) {
        this.onCommandReceived('system_status', transcript, { type: 'system_status' });
      }
    }
    // 未识别的命令
    else {
      this.speak('抱歉，我没有理解您的命令');
    }
  }

  // 注册命令
  registerCommand(commands, handler) {
    const commandArray = Array.isArray(commands) ? commands : [commands];
    commandArray.forEach(command => {
      this.commands.set(command, handler);
    });
  }

  // 注册默认命令
  registerDefaultCommands() {
    // 开始监听命令
    this.registerCommand(['开始监听', '开始语音', '语音控制'], () => {
      this.startListening();
      return { action: 'start_listening' };
    });

    // 停止监听命令
    this.registerCommand(['停止监听', '停止语音', '关闭语音'], () => {
      this.stopListening();
      return { action: 'stop_listening' };
    });

    // 帮助命令
    this.registerCommand(['帮助', '语音帮助', '命令列表'], () => {
      this.speak('您可以说：开始监听、停止监听、查询温度、查询报警、系统状态等');
      return { action: 'help' };
    });

    // 紧急停止命令
    this.registerCommand(['紧急停止', '立即停止', '停止所有'], () => {
      this.speak('执行紧急停止程序');
      return { action: 'emergency_stop' };
    });

    // 重置系统命令
    this.registerCommand(['重置系统', '重启系统', '系统重置'], () => {
      this.speak('正在重置系统');
      return { action: 'system_reset' };
    });
  }

  // 开始语音识别
  startListening() {
    if (!this.recognition) {
      this.init();
    }

    if (!this.isListening) {
      try {
        this.recognition.start();
        this.speak('语音控制已启动');
      } catch (error) {
        console.error('启动语音识别失败:', error);
        this.speak('语音控制启动失败');
      }
    }
  }

  // 停止语音识别
  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.speak('语音控制已停止');
    }
  }

  // 语音合成
  speak(text, options = {}) {
    if (!this.synthesis) {
      console.warn('浏览器不支持语音合成');
      return;
    }

    // 停止当前播放
    this.synthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang || 'zh-CN';
    utterance.rate = options.rate || 1;
    utterance.pitch = options.pitch || 1;
    utterance.volume = options.volume || 1;

    utterance.onstart = () => {
      if (this.onStatusChange) {
        this.onStatusChange('speaking');
      }
    };

    utterance.onend = () => {
      if (this.onStatusChange) {
        this.onStatusChange('speaking_end');
      }
    };

    utterance.onerror = (event) => {
      console.error('语音合成错误:', event.error);
      if (this.onStatusChange) {
        this.onStatusChange('speaking_error', event.error);
      }
    };

    this.synthesis.speak(utterance);
  }

  // 设置语言
  setLanguage(lang) {
    this.language = lang;
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }

  // 设置命令回调
  setCommandCallback(callback) {
    this.onCommandReceived = callback;
  }

  // 设置状态变化回调
  setStatusCallback(callback) {
    this.onStatusChange = callback;
  }

  // 获取支持的语言列表
  getSupportedLanguages() {
    return [
      { code: 'zh-CN', name: '中文（简体）' },
      { code: 'zh-TW', name: '中文（繁体）' },
      { code: 'en-US', name: 'English (US)' },
      { code: 'ja-JP', name: '日本語' },
      { code: 'ko-KR', name: '한국어' }
    ];
  }

  // 获取语音合成声音列表
  getVoices() {
    return this.synthesis.getVoices();
  }

  // 清理资源
  cleanup() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
    if (this.synthesis) {
      this.synthesis.cancel();
    }
    this.commands.clear();
  }
}

// 创建单例实例
const speechService = new SpeechService();
export default speechService;
