// craco.config.js
const path = require("path");

module.exports = {
  webpack: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    configure: (webpackConfig) => {
      webpackConfig.watchOptions = {
        ...webpackConfig.watchOptions,
        ignored: [
          '**/node_modules/**',
          '**/.git/**',
          '**/build/**',
          '**/dist/**',
          '**/coverage/**',
          '**/public/**',
        ],
      };
      
      // Fix for source-map-loader errors with nested dependencies
      // Modify source-map-loader to ignore errors for missing source maps
      if (webpackConfig.module && webpackConfig.module.rules) {
        webpackConfig.module.rules.forEach((rule) => {
          if (Array.isArray(rule.use)) {
            rule.use.forEach((use) => {
              if (typeof use === 'object' && use.loader && use.loader.includes('source-map-loader')) {
                // Ignore errors from source-map-loader
                use.options = use.options || {};
                use.options.filterSourceMappingUrl = () => false;
              }
            });
          }
          // Also check for oneOf rules
          if (rule.oneOf) {
            rule.oneOf.forEach((oneOfRule) => {
              if (Array.isArray(oneOfRule.use)) {
                oneOfRule.use.forEach((use) => {
                  if (typeof use === 'object' && use.loader && use.loader.includes('source-map-loader')) {
                    use.options = use.options || {};
                    use.options.filterSourceMappingUrl = () => false;
                  }
                });
              }
            });
          }
        });
      }
      
      // Alternative: Remove source-map-loader entirely for node_modules
      // This is safer and prevents the error
      const sourceMapLoaderIndex = webpackConfig.module.rules.findIndex(
        (rule) => rule.enforce === 'pre' && rule.use && 
        rule.use.some((use) => use.loader && use.loader.includes('source-map-loader'))
      );
      
      if (sourceMapLoaderIndex !== -1) {
        const sourceMapRule = webpackConfig.module.rules[sourceMapLoaderIndex];
        // Exclude node_modules from source-map-loader
        if (sourceMapRule.exclude) {
          sourceMapRule.exclude = [
            ...(Array.isArray(sourceMapRule.exclude) ? sourceMapRule.exclude : [sourceMapRule.exclude]),
            /node_modules/,
          ];
        } else {
          sourceMapRule.exclude = /node_modules/;
        }
      }
      
      return webpackConfig;
    },
  },
};
