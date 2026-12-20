const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';
  
  return {
    entry: {
      background: './src/background.ts',
      content: './src/content.ts',
      popup: './src/popup/popup.ts',
      options: './src/options/options.ts',
      manager: './src/manager/manager.js',
      welcome: './src/welcome/welcome.ts'
    },
    
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          use: 'ts-loader',
          exclude: /node_modules/,
        },
        {
          test: /\.css$/i,
          use: ['style-loader', 'css-loader'],
        },
      ],
    },
    
    resolve: {
      extensions: ['.tsx', '.ts', '.js'],
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@shared': path.resolve(__dirname, '../shared/dist'),
        '@textforge/shared': path.resolve(__dirname, '../shared/dist')
      }
    },
    
    output: {
      filename: '[name].js',
      path: path.resolve(__dirname, 'dist'),
      clean: true,
    },
    
    plugins: [
      new CopyPlugin({
        patterns: [
          { from: 'public', to: '.', globOptions: { ignore: ['**/README.md'] } },
          { from: '../shared/config', to: 'config', noErrorOnMissing: true },
          { from: 'src/manager/manager.css', to: 'manager.css' },
          { from: 'src/popup/popup.css', to: 'popup.css' },
          { from: 'src/options/options.css', to: 'options.css' },
          { from: 'src/welcome/welcome.css', to: 'welcome.css' }
        ],
      }),
      
      new HtmlWebpackPlugin({
        template: './src/popup/popup.html',
        filename: 'popup.html',
        chunks: ['popup'],
        inject: false
      }),
      
      new HtmlWebpackPlugin({
        template: './src/options/options.html', 
        filename: 'options.html',
        chunks: ['options'],
        inject: false
      }),
      
      new HtmlWebpackPlugin({
        template: './src/welcome/welcome.html',
        filename: 'welcome.html',
        chunks: ['welcome'],
        inject: false
      }),
      
      new HtmlWebpackPlugin({
        template: './src/manager/manager.html',
        filename: 'manager.html',
        chunks: ['manager'],
        inject: 'body',
        scriptLoading: 'defer'
      })
    ],
    
    optimization: {
      minimize: isProduction,
    },
    
    devtool: isProduction ? false : 'cheap-module-source-map',
  };
};