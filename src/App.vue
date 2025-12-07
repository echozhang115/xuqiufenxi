<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'

// 状态管理
const images = ref([])  // 改为图片数组
const imageUrls = ref([])  // 改为图片URL数组
const isAnalyzing = ref(false)
const analysisResult = ref('')
const isResultSaved = ref(false)
const previewIndex = ref(-1)  // 当前预览的图片索引
const showPreview = ref(false)  // 是否显示预览

// 产品介绍区域显示状态
const showIntro = ref(true)
// 图片上传区域显示状态
const showUpload = ref(true)
// AI分析区域显示状态
const showAnalysis = ref(false)
// 结果显示区域显示状态
const showResult = ref(false)

// 处理图片选择
const handleImageSelect = (event) => {
  const files = Array.from(event.target.files)
  if (files.length > 0) {
    // 添加新选择的图片到数组开头
    files.forEach(file => {
      images.value.unshift(file)
      imageUrls.value.unshift(URL.createObjectURL(file))
    })
    showAnalysis.value = true
    showResult.value = false
    isResultSaved.value = false
  }
}

// 删除单张图片
const removeImage = (index) => {
  // 释放URL对象
  URL.revokeObjectURL(imageUrls.value[index])
  // 从数组中移除
  images.value.splice(index, 1)
  imageUrls.value.splice(index, 1)
  // 如果没有图片了，隐藏分析区域
  if (images.value.length === 0) {
    showAnalysis.value = false
  }
}

// 预览图片
const previewImage = (index) => {
  previewIndex.value = index
  showPreview.value = true
}

// 关闭预览
const closePreview = () => {
  showPreview.value = false
  previewIndex.value = -1
}

// 处理图片上传和分析（分析所有上传图片）
const analyzeImage = async () => {
  if (images.value.length === 0) return
  
  isAnalyzing.value = true
  showResult.value = false
  
  try {
    // 创建FormData对象，添加所有上传的图片
    const formData = new FormData()
    images.value.forEach((image, index) => {
      formData.append(`images`, image)  // 使用相同的字段名，后端会接收为数组
    })
    
    // 调用后端API进行分析
    const response = await axios.post('/api/analyze', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    // 显示分析结果
    analysisResult.value = response.data.result
    showResult.value = true
  } catch (error) {
    console.error('分析失败:', error)
    analysisResult.value = '分析失败，请重试。错误信息：' + (error.response?.data?.message || error.message)
    showResult.value = true
  } finally {
    isAnalyzing.value = false
  }
}

// 保存结果
const saveResult = async () => {
  if (!analysisResult.value) return
  
  try {
    const response = await axios.post('/api/save', {
      imageUrl: imageUrls.value[0],  // 使用第一张图片的URL
      result: analysisResult.value
    })
    
    if (response.data.success) {
      isResultSaved.value = true
      setTimeout(() => {
        isResultSaved.value = false
      }, 2000)
    }
  } catch (error) {
    console.error('保存失败:', error)
  }
}

// 将Markdown格式转换为HTML
const formattedResult = computed(() => {
  if (!analysisResult.value) return ''
  
  try {
    // 解析API响应，提取实际分析结果
    let resultText = ''
    
    // 如果是字符串，先尝试解析为JSON
    const result = typeof analysisResult.value === 'string' ? JSON.parse(analysisResult.value) : analysisResult.value
    
    // 提取核心分析文本
    if (Array.isArray(result)) {
      // 遍历结果数组
      for (const item of result) {
        if (item.type === 'message' && item.role === 'assistant' && Array.isArray(item.content)) {
          // 查找output_text类型的内容
          const outputText = item.content.find(content => content.type === 'output_text')
          if (outputText && outputText.text) {
            resultText = outputText.text
            break
          }
        } else if (item.content && typeof item.content === 'object' && Array.isArray(item.content)) {
          // 查找output_text类型的内容
          const outputText = item.content.find(content => content.type === 'output_text')
          if (outputText && outputText.text) {
            resultText = outputText.text
            break
          }
        }
      }
    } else if (result.message && Array.isArray(result.message)) {
      // 另一种可能的响应结构
      const assistantMsg = result.message.find(msg => msg.role === 'assistant')
      if (assistantMsg && Array.isArray(assistantMsg.content)) {
        const outputText = assistantMsg.content.find(content => content.type === 'output_text')
        if (outputText && outputText.text) {
          resultText = outputText.text
        }
      }
    } else if (result.content && Array.isArray(result.content)) {
      // 直接在content数组中查找
      const outputText = result.content.find(content => content.type === 'output_text')
      if (outputText && outputText.text) {
        resultText = outputText.text
      }
    } else if (typeof result === 'string') {
      // 如果结果本身就是字符串
      resultText = result
    }
    
    // 如果没有提取到内容，使用原始文本
    if (!resultText) {
      resultText = typeof analysisResult.value === 'string' ? analysisResult.value : JSON.stringify(analysisResult.value)
    }
    
    // 处理Markdown格式
    let html = resultText
    
    // 处理换行
    html = html.replace(/\n\n/g, '</p><p>')
    html = html.replace(/\n/g, '<br>')
    html = '<p>' + html + '</p>'
    
    // 处理标题
    html = html.replace(/<p># (.*?)<\/p>/g, '<h2>$1</h2>')
    html = html.replace(/<p>## (.*?)<\/p>/g, '<h3>$1</h3>')
    html = html.replace(/<p>### (.*?)<\/p>/g, '<h4>$1</h4>')
    
    // 处理列表
    html = html.replace(/<p>\- (.*?)<\/p>/g, '<li>$1</li>')
    html = html.replace(/(<li>.*?<\/li>)/gs, '<ul>$1</ul>')
    
    // 处理粗体
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    
    // 处理斜体
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>')
    
    return html
  } catch (error) {
    console.error('解析结果失败:', error)
    // 如果解析失败，显示原始内容
    const text = typeof analysisResult.value === 'string' ? analysisResult.value : JSON.stringify(analysisResult.value)
    return '<p>' + text + '</p>'
  }
})

// 重新上传
const reupload = () => {
  // 释放所有URL对象
  imageUrls.value.forEach(url => URL.revokeObjectURL(url))
  // 重置状态
  images.value = []
  imageUrls.value = []
  analysisResult.value = ''
  showAnalysis.value = false
  showResult.value = false
  isResultSaved.value = false
  // 重置文件输入
  const fileInput = document.getElementById('image-upload')
  if (fileInput) {
    fileInput.value = ''
  }
}

// 页面加载时的初始化
onMounted(() => {
  // 可以在这里添加初始化逻辑
})
</script>

<template>
  <div class="app-container">
    <!-- 头部 -->
    <header class="app-header">
      <h1 class="app-title">个人动态分析</h1>
      <p class="app-subtitle">上传社交媒体动态图片，获取精准互动方案</p>
    </header>
    
    <!-- 主要内容区域 -->
    <main class="main-content">
      <!-- 图片上传区域 -->
      <section v-if="showUpload" class="upload-section">
        <div class="upload-card">
          <h2>上传图片</h2>
          <!-- 上传区域 -->
          <div class="upload-area">
            <input 
              id="image-upload" 
              type="file" 
              accept="image/*" 
              @change="handleImageSelect" 
              class="file-input"
              multiple
            />
            <label for="image-upload" class="upload-label">
              <div class="upload-placeholder">
                <span class="upload-icon">📁</span>
                <p>点击或拖拽图片到此处上传</p>
                <p class="upload-hint">支持JPG、PNG格式，最大5MB，可多选</p>
              </div>
            </label>
          </div>
          
          <!-- 已上传图片列表 -->
          <div v-if="imageUrls.length > 0" class="uploaded-images-section">
            <h3>已上传图片</h3>
            <div class="image-list">
              <div 
                v-for="(url, index) in imageUrls" 
                :key="index" 
                class="image-item"
                @click="previewImage(index)"
              >
                <img :src="url" class="preview-image" />
                <button 
                  @click.stop="removeImage(index)" 
                  class="remove-btn"
                  title="删除图片"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      <!-- AI分析区域 -->
      <section v-if="showAnalysis" class="analysis-section">
        <div class="analysis-card">
          <h2>AI分析</h2>
          <button 
            @click="analyzeImage" 
            class="analyze-btn"
            :disabled="isAnalyzing"
          >
            <span v-if="isAnalyzing" class="loading-spinner"></span>
            {{ isAnalyzing ? '分析中...' : '开始分析' }}
          </button>
        </div>
      </section>
      
      <!-- 结果显示区域 -->
      <section v-if="showResult" class="result-section">
        <div class="result-card">
          <div class="result-header">
            <h2>分析结果</h2>
            <button @click="saveResult" class="save-btn">
              <span v-if="isResultSaved" class="saved-icon">✅</span>
              {{ isResultSaved ? '已保存' : '保存结果' }}
            </button>
          </div>
          <div class="result-content">
            <div class="result-text" v-html="formattedResult"></div>
          </div>
          <div class="result-actions">
            <button @click="reupload" class="reupload-btn">重新上传</button>
          </div>
        </div>
      </section>
    </main>
    
    <!-- 底部 -->
    <footer class="app-footer">
      <p>&copy; 2024 个人动态分析工具</p>
    </footer>
  </div>
  
  <!-- 图片预览组件 -->
  <div v-if="showPreview" class="preview-overlay" @click="closePreview">
    <div class="preview-container" @click.stop>
      <button class="close-preview" @click="closePreview">✕</button>
      <img :src="imageUrls[previewIndex]" class="full-preview-image" />
    </div>
  </div>
</template>

<style scoped>
/* 全局样式 */
.app-container {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f5f5f5;
  min-height: 100vh;
  box-sizing: border-box;
}

/* 头部样式 */
.app-header {
  text-align: center;
  margin-bottom: 30px;
  padding: 20px 0;
  border-bottom: 1px solid #e0e0e0;
}

.app-title {
  font-size: 28px;
  font-weight: bold;
  color: #333;
  margin-bottom: 10px;
}

.app-subtitle {
  font-size: 16px;
  color: #666;
}

/* 主要内容样式 */
.main-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 卡片基础样式 */
.intro-card, .upload-card, .analysis-card, .result-card {
  background-color: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
}

/* 标题样式 */
h2 {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin-bottom: 15px;
}

/* 产品介绍区域 */
.intro-section {
  text-align: center;
}

.intro-card ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.intro-card li {
  font-size: 16px;
  color: #555;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
}

.intro-card li:last-child {
  border-bottom: none;
}

/* 图片上传区域 */
.upload-section {
  text-align: center;
}

.upload-area {
  position: relative;
  width: 100%;
  height: 200px;
  border: 2px dashed #ddd;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 20px;
}

.upload-area:hover {
  border-color: #666;
  background-color: #fafafa;
}

.file-input {
  position: absolute;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  z-index: 2;
}

.upload-label {
  display: block;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.upload-placeholder {
  text-align: center;
  color: #999;
}

.upload-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 10px;
}

.upload-hint {
  font-size: 12px;
  margin-top: 10px;
  color: #bbb;
}

.preview-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: cover;
}

/* 已上传图片区域 */
.uploaded-images-section {
  margin-top: 20px;
  text-align: left;
}

.uploaded-images-section h3 {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 15px;
}

/* 图片列表样式 */
.image-list {
  display: flex;
  flex-wrap: nowrap;
  gap: 10px;
  width: 100%;
  padding: 0;
  box-sizing: border-box;
  margin-top: 20px;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 10px;
  scroll-behavior: smooth;
  /* 隐藏滚动条但保持功能 */
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* 隐藏WebKit浏览器的滚动条 */
.image-list::-webkit-scrollbar {
  display: none;
}

/* 图片项样式 */
.image-item {
  position: relative;
  width: 150px;
  height: 150px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: transform 0.2s ease;
  flex-shrink: 0;
}

.image-item:hover {
  transform: scale(1.02);
}

.image-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 删除按钮样式 */
.remove-btn {
  position: absolute;
  top: 5px;
  right: 5px;
  background-color: rgba(255, 0, 0, 0.8);
  color: white;
  border: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: background-color 0.3s ease;
}

.remove-btn:hover {
  background-color: rgba(255, 0, 0, 1);
}

/* AI分析区域 */
.analysis-section {
  text-align: center;
}

.analyze-btn {
  background-color: #4CAF50;
  color: white;
  border: none;
  padding: 12px 30px;
  font-size: 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.analyze-btn:hover:not(:disabled) {
  background-color: #45a049;
}

.analyze-btn:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

/* 加载动画 */
.loading-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: #fff;
  animation: spin 1s ease-in-out infinite;
  margin-right: 8px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 结果显示区域 */
.result-section {
  text-align: center;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.save-btn {
  background-color: #2196F3;
  color: white;
  border: none;
  padding: 8px 20px;
  font-size: 14px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.save-btn:hover {
  background-color: #0b7dda;
}

.saved-icon {
  margin-right: 5px;
}

.result-content {
  text-align: left;
  margin-bottom: 20px;
}

.result-image {
  max-width: 100%;
  height: 200px;
  overflow: hidden;
  border-radius: 8px;
  margin-bottom: 20px;
}

.result-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.result-text {
  background-color: #f9f9f9;
  padding: 15px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.8;
  color: #333;
  max-height: 300px;
  overflow-y: auto;
}

.result-text p {
  margin-bottom: 15px;
  line-height: 1.8;
}

.result-text h2 {
  font-size: 18px;
  font-weight: bold;
  margin-top: 20px;
  margin-bottom: 10px;
  color: #2c3e50;
}

.result-text h3 {
  font-size: 16px;
  font-weight: bold;
  margin-top: 15px;
  margin-bottom: 8px;
  color: #34495e;
}

.result-text h4 {
  font-size: 15px;
  font-weight: bold;
  margin-top: 12px;
  margin-bottom: 5px;
  color: #34495e;
}

.result-text ul {
  margin-bottom: 15px;
  padding-left: 25px;
}

.result-text li {
  margin-bottom: 8px;
  line-height: 1.7;
}

.result-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
}

.reupload-btn {
  background-color: #f44336;
  color: white;
  border: none;
  padding: 10px 25px;
  font-size: 14px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.reupload-btn:hover {
  background-color: #da190b;
}

/* 底部样式 */
.app-footer {
  text-align: center;
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid #e0e0e0;
  color: #999;
  font-size: 12px;
}

/* 图片预览样式 */
.preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.preview-container {
  position: relative;
  max-width: 90%;
  max-height: 90%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.close-preview {
  position: absolute;
  top: -30px;
  right: -30px;
  background-color: rgba(255, 255, 255, 0.3);
  color: white;
  border: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: background-color 0.3s ease;
}

.close-preview:hover {
  background-color: rgba(255, 255, 255, 0.5);
}

.full-preview-image {
  max-width: 100%;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 8px;
}
</style>
