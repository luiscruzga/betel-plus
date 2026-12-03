// Extiende app.json con lo que depende del entorno. La versión vive en app.json (el workflow del APK la lee de ahí).
const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  const googleServices = path.join(__dirname, 'google-services.json');
  const projectId = process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId;
  return {
    ...config,
    android: {
      ...config.android,
      // Firebase es opcional: sin google-services.json no hay push remoto y la app usa el sondeo en segundo plano.
      ...(fs.existsSync(googleServices) ? { googleServicesFile: './google-services.json' } : {}),
    },
    extra: { ...config.extra, ...(projectId ? { eas: { projectId } } : {}) },
  };
};
