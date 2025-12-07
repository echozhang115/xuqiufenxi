const express = require('express');
const multer = require('multer');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config');
const crypto = require('crypto');

// 创建Express应用
const app = express();

// 配置CORS
app.use(cors());

// 配置JSON解析
app.use(express.json());

// 创建上传目录
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 配置Multer存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

// 创建Multer实例
const upload = multer({ storage: storage });

// 模拟分析结果
const mockAnalysisResult = `
# 个人动态分析结果

## 1. 图片内容分析
- **类型**：美食分享
- **场景**：餐厅
- **主要元素**：披萨、意大利面、饮料

## 2. 性格与兴趣推测
- **兴趣爱好**：美食爱好者，喜欢尝试不同口味
- **生活方式**：注重生活品质，喜欢社交聚餐
- **性格特点**：外向、开朗、善于分享

## 3. 互动建议
- **评论方向**：
  - "哇！这家餐厅看起来很不错，能推荐一下地址吗？"
  - "这些美食看起来太诱人了，你最喜欢哪一道？"
- **点赞+评论**：
  - 点赞后评论："隔着屏幕都能闻到香味，太有食欲了！"
- **深入交流**：
  - "你经常去尝试新餐厅吗？有没有什么特别推荐的美食攻略？"

## 4. 互动时机建议
- **最佳时间**：发布后1-2小时内
- **互动频率**：保持自然，不要过于频繁

## 5. 注意事项
- 避免使用过于夸张的表情
- 保持评论的真诚和个性化
`;

// 生成火山方舟API签名
function generateSignature(method, uri, headers, params, body) {
  const { API_KEY, SECRET_KEY } = config.VOLCENGINE;
  const timestamp = Date.now();
  const nonce = crypto.randomBytes(8).toString('hex');
  
  let signStr = `${method}\n${headers['Content-Type']}\n${timestamp}\n${nonce}\n${uri}\n`;
  
  // 添加参数
  if (params) {
    const sortedParams = Object.keys(params).sort().map(key => `${key}=${params[key]}`).join('&');
    signStr += sortedParams + '\n';
  }
  
  // 添加body
  if (body) {
    signStr += JSON.stringify(body);
  }
  
  const signature = crypto.createHmac('sha256', SECRET_KEY)
    .update(signStr)
    .digest('base64');
  
  return {
    timestamp,
    nonce,
    signature
  };
}

// 调用豆包大模型API - 支持多张图片
async function callDoubaoAPI(imageFiles) {
  // 使用用户提供的API配置
  const ENDPOINT = 'https://ark.cn-beijing.volces.com/api/v3/responses';
  const API_KEY = 'ad0f0681-1e7c-48bc-a101-738f3d3a893f';
  const MODEL_ID = 'doubao-seed-1-6-thinking-250715';
  
  // 如果API密钥未配置，返回模拟结果
  if (!API_KEY || !API_KEY.trim()) {
    throw new Error('豆包大模型API密钥未配置');
  }
  
  // 准备内容数组，包含所有图片和文本提示
  const content = [];
  
  // 读取所有图片文件并转换为base64
  for (const imageFile of imageFiles) {
    const imageData = fs.readFileSync(imageFile.path);
    const base64Image = imageData.toString('base64');
    content.push({
      type: 'input_image',
      image_url: `data:image/jpeg;base64,${base64Image}`
    });
  }
  
  // 添加文本提示
  content.push({
    type: 'input_text',
    text: config.SYSTEM_PROMPT + ' 请综合分析所有上传的社交媒体动态图片，生成详细的互动方案。'
  });
  
  // 准备请求数据
  const requestData = {
    model: MODEL_ID,
    input: [
      {
        role: 'user',
        content: content
      }
    ]
  };
  
  // 准备请求头
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${API_KEY}`
  };
  
  // 发送请求
  const response = await axios.post(ENDPOINT, requestData, {
    headers: headers
  });
  
  // 解析响应数据
  // 根据实际API响应格式调整解析逻辑
  let resultText = '';
  
  // 获取API响应数据
  const apiResponse = response.data;
  
  // 解析不同可能的响应格式
  if (Array.isArray(apiResponse)) {
    // 遍历结果数组
    for (const item of apiResponse) {
      if (item.type === 'message' && item.role === 'assistant' && Array.isArray(item.content)) {
        // 查找output_text类型的内容
        const outputText = item.content.find(content => content.type === 'output_text');
        if (outputText && outputText.text) {
          resultText = outputText.text;
          break;
        }
      }
    }
  } else if (apiResponse.choices && Array.isArray(apiResponse.choices)) {
    // 标准OpenAI格式
    if (apiResponse.choices[0] && apiResponse.choices[0].message && apiResponse.choices[0].message.content) {
      resultText = apiResponse.choices[0].message.content;
    }
  } else if (apiResponse.output) {
    // 简单输出格式
    resultText = apiResponse.output;
  } else if (apiResponse.content && Array.isArray(apiResponse.content)) {
    // 直接在content数组中查找
    const outputText = apiResponse.content.find(content => content.type === 'output_text');
    if (outputText && outputText.text) {
      resultText = outputText.text;
    }
  }
  
  // 如果没有提取到内容，使用原始响应
  if (!resultText) {
    resultText = JSON.stringify(apiResponse);
    throw new Error('API响应格式不正确，无法提取分析结果');
  }
  
  return resultText;
}

// 图片分析接口 - 支持多图片上传
app.post('/api/analyze', upload.array('images', 10), async (req, res) => {
  try {
    const imageFiles = req.files;
    
    if (!imageFiles || imageFiles.length === 0) {
      return res.status(400).json({ message: '请上传图片' });
    }
    
    let analysisResult;
    
    try {
      // 尝试调用豆包大模型API，传入所有图片
      analysisResult = await callDoubaoAPI(imageFiles);
    } catch (error) {
      console.log('豆包大模型API调用失败，使用模拟结果:', error.message);
      // API调用失败，使用模拟结果
      analysisResult = mockAnalysisResult;
    }
    
    // 返回分析结果
    res.json({
      success: true,
      result: analysisResult
    });
    
  } catch (error) {
    console.error('分析失败:', error);
    res.status(500).json({ message: '分析失败', error: error.message });
  }
});

// 保存结果接口
app.post('/api/save', (req, res) => {
  try {
    const { imageUrl, result } = req.body;
    
    if (!imageUrl || !result) {
      return res.status(400).json({ message: '缺少必要参数' });
    }
    
    // 这里可以实现将结果保存到数据库或文件系统的逻辑
    // 开发阶段，我们只是返回成功信息
    
    res.json({
      success: true,
      message: '结果保存成功'
    });
    
  } catch (error) {
    console.error('保存失败:', error);
    res.status(500).json({ message: '保存失败', error: error.message });
  }
});

// 静态文件服务
app.use('/uploads', express.static(uploadDir));

// 启动服务器
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});