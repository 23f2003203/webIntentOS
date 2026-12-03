const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/webintentos',
  jwtSecret: process.env.JWT_SECRET || 'webintentos-dev-fallback-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  aiProvider: (process.env.AI_PROVIDER || 'groq').toLowerCase(),
  aiModel: process.env.AI_MODEL || 'openai/gpt-oss-120b',
  groqApiKey: process.env.GROQ_API_KEY || '',
  xaiApiKey: process.env.XAI_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  redisUrl: process.env.REDIS_URL || '',
};

module.exports = env;
