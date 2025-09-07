// OpenCV.js 入侵检测服务
class OpenCVService {
  constructor() {
    this.isLoaded = false;
    this.cv = null;
    this.video = null;
    this.canvas = null;
    this.ctx = null;
    this.isDetecting = false;
    this.detectionInterval = null;
    this.backgroundSubtractor = null;
    this.peopleCount = 0;
    this.maxPeopleCount = 0;
    this.detectionHistory = [];
    this.onIntrusionDetected = null;
    this.onPeopleCountChanged = null;
    this.detectionThreshold = 0.3;
    this.minContourArea = 1000;
  }

  // 初始化OpenCV
  async init() {
    return new Promise((resolve, reject) => {
      if (this.isLoaded) {
        resolve();
        return;
      }

      // 检查OpenCV是否已加载
      if (typeof window.cv !== 'undefined') {
        this.cv = window.cv;
        this.isLoaded = true;
        this.initializeDetectors();
        resolve();
        return;
      }

      // 动态加载OpenCV.js
      const script = document.createElement('script');
      script.src = 'https://docs.opencv.org/4.8.0/opencv.js';
      script.async = true;
      
      script.onload = () => {
        this.cv = window.cv;
        this.isLoaded = true;
        this.initializeDetectors();
        resolve();
      };
      
      script.onerror = () => {
        reject(new Error('Failed to load OpenCV.js'));
      };
      
      document.head.appendChild(script);
    });
  }

  // 初始化检测器
  initializeDetectors() {
    if (!this.cv) return;

    try {
      // 创建背景减除器
      this.backgroundSubtractor = new this.cv.BackgroundSubtractorMOG2(500, 16, true);
    } catch (error) {
      console.error('初始化检测器失败:', error);
    }
  }

  // 设置视频流
  async setupVideo(videoElement, canvasElement) {
    this.video = videoElement;
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');

    try {
      // 请求摄像头权限
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'environment'
        }
      });

      this.video.srcObject = stream;
      this.video.play();

      return true;
    } catch (error) {
      console.error('获取摄像头权限失败:', error);
      throw error;
    }
  }

  // 开始入侵检测
  startDetection() {
    if (!this.isLoaded || !this.video || this.isDetecting) {
      return;
    }

    this.isDetecting = true;
    this.detectionInterval = setInterval(() => {
      this.detectIntrusion();
    }, 100); // 每100ms检测一次
  }

  // 停止入侵检测
  stopDetection() {
    this.isDetecting = false;
    if (this.detectionInterval) {
      clearInterval(this.detectionInterval);
      this.detectionInterval = null;
    }
  }

  // 入侵检测主函数
  detectIntrusion() {
    if (!this.video || !this.canvas || !this.cv || !this.backgroundSubtractor) {
      return;
    }

    try {
      // 创建OpenCV Mat对象
      const src = this.cv.imread(this.video);
      const fgmask = new this.cv.Mat();
      const fgmaskMorph = new this.cv.Mat();
      const contours = new this.cv.MatVector();
      const hierarchy = new this.cv.Mat();

      // 背景减除
      this.backgroundSubtractor.apply(src, fgmask, -1);

      // 形态学操作去噪
      const kernel = this.cv.getStructuringElement(this.cv.MORPH_ELLIPSE, new this.cv.Size(5, 5));
      this.cv.morphologyEx(fgmask, fgmaskMorph, this.cv.MORPH_OPEN, kernel);
      this.cv.morphologyEx(fgmaskMorph, fgmaskMorph, this.cv.MORPH_CLOSE, kernel);

      // 查找轮廓
      this.cv.findContours(fgmaskMorph, contours, hierarchy, this.cv.RETR_EXTERNAL, this.cv.CHAIN_APPROX_SIMPLE);

      // 分析轮廓
      const peopleDetected = this.analyzeContours(contours, src);

      // 更新人数统计
      this.updatePeopleCount(peopleDetected);

      // 绘制检测结果
      this.drawDetectionResults(src, contours);

      // 清理资源
      src.delete();
      fgmask.delete();
      fgmaskMorph.delete();
      contours.delete();
      hierarchy.delete();
      kernel.delete();

    } catch (error) {
      console.error('入侵检测失败:', error);
    }
  }

  // 分析轮廓
  analyzeContours(contours, src) {
    let peopleDetected = 0;
    const validContours = [];

    for (let i = 0; i < contours.size(); i++) {
      const contour = contours.get(i);
      const area = this.cv.contourArea(contour);
      const rect = this.cv.boundingRect(contour);
      const aspectRatio = rect.width / rect.height;

      // 过滤条件：面积、宽高比
      if (area > this.minContourArea && aspectRatio > 0.3 && aspectRatio < 2.0) {
        peopleDetected++;
        validContours.push({
          contour,
          area,
          rect,
          aspectRatio
        });
      }
    }

    // 检查是否有入侵
    if (peopleDetected > this.maxPeopleCount) {
      this.handleIntrusionDetected(peopleDetected, validContours);
    }

    return peopleDetected;
  }

  // 处理入侵检测
  handleIntrusionDetected(count, contours) {
    const intrusion = {
      id: Date.now(),
      timestamp: new Date(),
      peopleCount: count,
      maxAllowed: this.maxPeopleCount,
      severity: count > this.maxPeopleCount * 2 ? 'critical' : 'warning',
      location: '监控区域',
      contours: contours.map(c => ({
        area: c.area,
        rect: {
          x: c.rect.x,
          y: c.rect.y,
          width: c.rect.width,
          height: c.rect.height
        }
      }))
    };

    this.detectionHistory.unshift(intrusion);
    if (this.detectionHistory.length > 100) {
      this.detectionHistory = this.detectionHistory.slice(0, 100);
    }

    if (this.onIntrusionDetected) {
      this.onIntrusionDetected(intrusion);
    }
  }

  // 更新人数统计
  updatePeopleCount(newCount) {
    if (newCount !== this.peopleCount) {
      this.peopleCount = newCount;
      if (this.onPeopleCountChanged) {
        this.onPeopleCountChanged(newCount);
      }
    }
  }

  // 绘制检测结果
  drawDetectionResults(src, contours) {
    // 在画布上绘制检测结果
    this.cv.imshow(this.canvas, src);

    // 绘制轮廓
    this.ctx.strokeStyle = '#00ff00';
    this.ctx.lineWidth = 2;

    for (let i = 0; i < contours.size(); i++) {
      const contour = contours.get(i);
      const area = this.cv.contourArea(contour);
      
      if (area > this.minContourArea) {
        const rect = this.cv.boundingRect(contour);
        this.ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
        
        // 绘制标签
        this.ctx.fillStyle = '#00ff00';
        this.ctx.font = '14px Arial';
        this.ctx.fillText('Person', rect.x, rect.y - 5);
      }
    }

    // 绘制人数统计
    this.ctx.fillStyle = '#ff0000';
    this.ctx.font = 'bold 20px Arial';
    this.ctx.fillText(`People: ${this.peopleCount}`, 10, 30);
  }

  // 设置最大允许人数
  setMaxPeopleCount(count) {
    this.maxPeopleCount = count;
  }

  // 设置检测阈值
  setDetectionThreshold(threshold) {
    this.detectionThreshold = threshold;
  }

  // 设置最小轮廓面积
  setMinContourArea(area) {
    this.minContourArea = area;
  }

  // 获取检测历史
  getDetectionHistory() {
    return [...this.detectionHistory];
  }

  // 获取当前人数
  getCurrentPeopleCount() {
    return this.peopleCount;
  }

  // 设置入侵检测回调
  setIntrusionCallback(callback) {
    this.onIntrusionDetected = callback;
  }

  // 设置人数变化回调
  setPeopleCountCallback(callback) {
    this.onPeopleCountChanged = callback;
  }

  // 获取检测统计
  getDetectionStats() {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const recentDetections = this.detectionHistory.filter(
      detection => detection.timestamp > last24h
    );

    return {
      totalDetections: this.detectionHistory.length,
      recentDetections: recentDetections.length,
      currentPeopleCount: this.peopleCount,
      maxPeopleCount: this.maxPeopleCount,
      averagePeopleCount: recentDetections.length > 0 
        ? recentDetections.reduce((sum, d) => sum + d.peopleCount, 0) / recentDetections.length 
        : 0
    };
  }

  // 清理资源
  cleanup() {
    this.stopDetection();
    
    if (this.video && this.video.srcObject) {
      const tracks = this.video.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }

    if (this.backgroundSubtractor) {
      this.backgroundSubtractor.delete();
    }
  }
}

// 创建单例实例
const opencvService = new OpenCVService();
export default opencvService;
