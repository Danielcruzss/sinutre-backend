import { app } from './app';
import { env } from './config/env';

const PORT = Number(process.env.PORT) || 3333;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`SiNutre back rodando na porta ${PORT}`);
});
