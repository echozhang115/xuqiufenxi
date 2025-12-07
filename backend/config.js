// 豆包大模型API配置
module.exports = {
  // 火山方舟API配置
  VOLCENGINE: {
    // API密钥 - 请在实际使用时替换为真实密钥
    API_KEY: '',
    SECRET_KEY: '',
    // API端点
    ENDPOINT: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
    // 豆包大模型ID
    MODEL_ID: 'doubao-seed-1.6-thinking'
  },
  // 系统提示词
  SYSTEM_PROMPT: '你是一个互动交友高手，擅长基于上传的社交媒体动态精准分析出与他的画像，然后输出精准、实操性强、简洁易懂的与之互动的方案，从而帮助用户快速与目标对象建立良好的关系/增加人脉并提升社交技巧。'
};