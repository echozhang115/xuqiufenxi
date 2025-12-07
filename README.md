# 个人社交分析H5应用

基于AI的个人社交动态分析工具，帮助用户快速了解目标社交对象并提供精准的互动方案。

## 项目介绍

本项目是一个基于AI大模型的个人社交分析H5应用，用户可以上传社交媒体动态图片（如朋友圈截图），AI会分析图片内容并生成详细的互动方案，包括人物形象分析、聊天话题建议、朋友圈互动策略等。

## 核心功能

- 📸 **图片上传**：支持上传社交媒体动态图片
- 🤖 **AI分析**：基于豆包大模型进行图片内容分析
- 📊 **结果展示**：生成详细的社交互动方案
- 💾 **结果保存**：支持保存分析结果
- 🔄 **重新上传**：支持重新上传新图片进行分析

## 技术栈

### 前端
- Vue.js 3：现代化的前端框架
- Vite：快速的前端构建工具
- Axios：HTTP请求库
- CSS3：响应式布局和样式

### 后端
- Node.js：JavaScript运行时
- Express：Web应用框架
- Multer：文件上传中间件
- Axios：HTTP请求库
- Crypto：API签名生成

### AI模型
- 豆包大模型（doubao-seed-1.6-thinking）：火山方舟API

## 项目结构

```
personal-social-analysis/
├── src/                # 前端源码
│   ├── App.vue        # 主应用组件
│   ├── main.js        # 应用入口
│   ├── style.css      # 全局样式
│   ├── components/    # 组件目录
│   └── assets/        # 静态资源
├── backend/           # 后端源码
│   ├── server.js      # 后端服务器
│   ├── config.js      # API配置
│   └── package.json   # 后端依赖
├── public/            # 公共资源
├── package.json       # 前端依赖
├── vite.config.js     # Vite配置
├── TESTING.md         # 测试说明
└── README.md          # 项目说明
```

## 快速开始

### 1. 安装依赖

```bash
# 安装前端依赖
cd personal-social-analysis
npm install

# 安装后端依赖
cd backend
npm install
```

### 2. 配置AI模型API（可选）

如果您有火山方舟API密钥，可以在 `backend/config.js` 中配置：

```javascript
module.exports = {
  VOLCENGINE: {
    API_KEY: 'your-api-key',  // 替换为您的API密钥
    SECRET_KEY: 'your-secret-key',  // 替换为您的密钥
    ENDPOINT: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
    MODEL_ID: 'doubao-seed-1.6-thinking'
  },
  SYSTEM_PROMPT: '...'
};
```

### 3. 启动服务

```bash
# 启动前端开发服务器
cd personal-social-analysis
npm run dev

# 启动后端服务器
cd backend
npm start
```

### 4. 访问应用

前端地址：http://localhost:5173/
后端地址：http://localhost:3001/

## 部署说明

### 前端部署（Vercel）

1. 将项目推送到GitHub仓库
2. 在Vercel中导入GitHub仓库
3. 配置项目信息：
   - 构建命令：`npm run build`
   - 输出目录：`dist`
   - 环境变量：无需额外配置
4. 点击"Deploy"部署应用

### 后端部署（可选）

如果需要使用真实的豆包大模型API，需要部署后端服务：

1. 选择云服务提供商（如AWS、阿里云、腾讯云等）
2. 创建Node.js应用实例
3. 上传backend目录代码
4. 安装依赖：`npm install`
5. 设置环境变量（API_KEY、SECRET_KEY等）
6. 启动服务：`npm start`
7. 配置域名和HTTPS

### 前后端连接

在生产环境中，需要修改前端代码中的API请求地址：

1. 打开 `src/App.vue`
2. 修改API请求地址为您的后端服务地址：
   ```javascript
   const response = await axios.post('/api/analyze', formData, {
     headers: {
       'Content-Type': 'multipart/form-data'
     }
   });
   ```

## 测试

详细的测试说明请参考 [TESTING.md](TESTING.md) 文件。

## 注意事项

1. **图片格式**：支持JPG、PNG格式，建议大小小于10MB
2. **API密钥**：未配置API密钥时会使用模拟分析结果
3. **网络连接**：需要稳定的网络连接以确保API调用正常
4. **隐私保护**：上传的图片仅用于分析，不会存储在服务器上

## 开发计划

- [ ] 支持多种社交平台图片格式
- [ ] 添加更多互动策略模板
- [ ] 支持结果导出为PDF
- [ ] 添加用户反馈功能
- [ ] 优化移动端体验

## 许可证

MIT License

## 联系方式

如有问题或建议，请联系项目负责人。