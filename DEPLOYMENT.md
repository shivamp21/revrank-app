# 🚀 RevRank Deployment Guide

This guide walks you through deploying RevRank to production.

## Prerequisites

- Completed local setup and verified everything works
- Production Supabase project (can use same as development)
- Domain name (optional but recommended)

## 1. Production Supabase Setup

### Database
1. Log into your Supabase dashboard
2. Go to SQL Editor
3. Ensure the schema from `supabase-schema-safe.sql` is applied
4. Verify all tables exist and RLS policies are enabled

### Storage
1. Go to **Storage** in Supabase dashboard
2. Ensure `car-images` bucket exists
3. Make sure it's set to **Public**
4. Verify upload permissions are configured

### Authentication
1. Go to **Authentication** → **URL Configuration**
2. Add your production domain to **Redirect URLs**
   - Example: `https://revrank.app`
   - Example: `https://your-app.vercel.app`
3. Update **Site URL** to your production domain

### (Optional) Enable OAuth
If using Google sign-in:
1. Go to **Authentication** → **Providers** → **Google**
2. Follow instructions to set up OAuth credentials
3. Add authorized redirect URI from Supabase

## 2. Deploy to Vercel

### Quick Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/revrank)

### Manual Deploy

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Ready for production"
   git push origin main
   ```

2. **Import to Vercel**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Import your GitHub repository
   - Vercel will auto-detect Vite configuration

3. **Configure Environment Variables**
   In Vercel dashboard → Settings → Environment Variables, add:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_GEMINI_API_KEY=your-gemini-key
   ```

4. **Deploy**
   - Click "Deploy"
   - Wait for build to complete
   - Your app is live! 🎉

### Custom Domain (Optional)
1. Go to Vercel dashboard → Domains
2. Add your custom domain
3. Update DNS records as instructed
4. SSL certificate will be auto-provisioned

## 3. Deploy to Netlify

### Quick Deploy

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

### Manual Deploy

1. **Build Project**
   ```bash
   npm run build
   ```

2. **Deploy via Netlify CLI**
   ```bash
   npm install -g netlify-cli
   netlify login
   netlify deploy --prod --dir=dist
   ```

3. **Or Deploy via Netlify UI**
   - Go to [app.netlify.com](https://app.netlify.com)
   - Drag and drop your `dist` folder
   - Configure environment variables in Site Settings

4. **Set Environment Variables**
   - Go to Site Settings → Build & Deploy → Environment
   - Add the same variables as Vercel

## 4. Deploy to Custom Server

### Build for Production
```bash
npm run build
```

### Serve with Node.js
```bash
npm install -g serve
serve -s dist -l 3000
```

### Serve with Nginx
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    root /var/www/revrank/dist;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### Docker Deployment
```dockerfile
FROM node:18-alpine as builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## 5. Post-Deployment Checklist

- [ ] Test signup and login
- [ ] Upload a test car photo
- [ ] Verify image appears in Supabase Storage
- [ ] Check feed loads correctly
- [ ] Test like and comment functionality
- [ ] Verify leaderboard updates
- [ ] Test logout and re-login
- [ ] Check mobile responsiveness
- [ ] Verify HTTPS is working
- [ ] Test Google OAuth (if enabled)

## 6. Monitoring & Analytics

### Supabase Dashboard
Monitor:
- Database performance
- Storage usage
- Authentication metrics
- API calls

### Optional: Add Analytics
Consider adding:
- Google Analytics
- Plausible Analytics
- PostHog

## 7. Environment-Specific Configuration

### Development
```bash
VITE_SUPABASE_URL=http://localhost:54321
```

### Staging
```bash
VITE_SUPABASE_URL=https://staging-project.supabase.co
```

### Production
```bash
VITE_SUPABASE_URL=https://prod-project.supabase.co
```

## 8. CI/CD Pipeline (Optional)

### GitHub Actions Example
Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Vercel
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID}}
          vercel-project-id: ${{ secrets.PROJECT_ID}}
```

## 9. Scaling Considerations

### Database
- Supabase free tier includes 500MB database
- Upgrade to Pro ($25/mo) for 8GB + better performance
- Enable connection pooling for high traffic

### Storage
- Free tier: 1GB storage
- Pro tier: 100GB storage
- Use CDN for faster image delivery

### API Limits
- Monitor Gemini API usage
- Implement rate limiting on frontend
- Consider caching AI responses

## 10. Troubleshooting

### Build Errors
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Check Node version matches requirement (18+)
- Verify all environment variables are set

### Database Connection Issues
- Check URL is correct (should start with `https://`)
- Verify anon key is copied correctly
- Ensure RLS policies allow access

### Image Upload Failures
- Verify storage bucket is public
- Check bucket name matches code (`car-images`)
- Ensure proper CORS settings

## 📞 Support

For deployment issues:
- Check [Supabase docs](https://supabase.com/docs)
- Visit [Vercel docs](https://vercel.com/docs)
- Open an issue on GitHub

---

**Your app is production ready! 🎉🚀**
