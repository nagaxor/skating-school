/** @type {import('next').NextConfig} */
const securityHeaders=[
 {key:'X-Content-Type-Options',value:'nosniff'},
 {key:'X-Frame-Options',value:'DENY'},
 {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
 {key:'Permissions-Policy',value:'camera=(self), microphone=(), geolocation=(), payment=(self)'},
 {key:'Cross-Origin-Opener-Policy',value:'same-origin'},
 {key:'Cross-Origin-Resource-Policy',value:'same-origin'},
 {key:'X-DNS-Prefetch-Control',value:'off'},
 ...(process.env.NODE_ENV === 'production' ? [{key:'Strict-Transport-Security',value:'max-age=63072000; includeSubDomains; preload'}] : []),
 // CSP is NOT set here — middleware.js generates a per-request nonce-based
 // CSP and injects it as a response header. A static CSP here would conflict
 // and would still require unsafe-inline, defeating the nonce approach.
];
// Dev-only "N" badge covers the phone header/tab bar in any corner; error overlays still appear.
const nextConfig={poweredByHeader:false,reactStrictMode:true,devIndicators:false,async headers(){return[
 {source:'/api/:path*',headers:[...securityHeaders,{key:'Cache-Control',value:'no-store'}]},
 {source:'/(.*)',headers:securityHeaders},
 {source:'/sw.js',headers:[{key:'Service-Worker-Allowed',value:'/'},{key:'Cache-Control',value:'no-cache'},{key:'Content-Type',value:'application/javascript'}]},
 ];}};
module.exports=nextConfig;
