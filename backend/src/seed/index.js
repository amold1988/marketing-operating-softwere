require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { connectDB }    = require('../config/database');
const User             = require('../models/User');
const Lead             = require('../models/Lead');
const LeadActivity     = require('../models/LeadActivity');
const Campaign         = require('../models/Campaign');
const MarketingExpense = require('../models/MarketingExpense');
const MetaAdsReport    = require('../models/MetaAdsReport');
const GoogleAdsReport  = require('../models/GoogleAdsReport');
const EmailCampaign    = require('../models/EmailCampaign');
const SocialMediaPost  = require('../models/SocialMediaPost');
const SEOProject       = require('../models/SEOProject');
const SEOKeyword       = require('../models/SEOKeyword');
const Notification     = require('../models/Notification');
const CompanySettings  = require('../models/CompanySettings');
const Task             = require('../models/Task');
const CreativeRequest  = require('../models/CreativeRequest');
const TeamMember       = require('../models/TeamMember');
const GoogleBusinessProfile = require('../models/GoogleBusinessProfile');
const RolePermission   = require('../models/RolePermission');
const { DEFAULT_ROLES } = require('../config/defaultRoles');
const logger           = require('../utils/logger');

const rnd    = (min, max) => Math.round(Math.random() * (max - min) + min);
const daysAgo= (n) => new Date(Date.now() - n * 24 * 3600 * 1000);
const fmtD   = (d) => d.toISOString().slice(0,10);

const seed = async () => {
  await connectDB();
  logger.info('🌱 Seeding MOS database — please wait…');

  // Clear all collections
  await Promise.all([
    User.deleteMany(), Lead.deleteMany(), LeadActivity.deleteMany(),
    Campaign.deleteMany(), MarketingExpense.deleteMany(),
    MetaAdsReport.deleteMany(), GoogleAdsReport.deleteMany(),
    EmailCampaign.deleteMany(), SocialMediaPost.deleteMany(),
    SEOProject.deleteMany(), SEOKeyword.deleteMany(),
    Notification.deleteMany(), CompanySettings.deleteMany(),
    Task.deleteMany(), CreativeRequest.deleteMany(), TeamMember.deleteMany(),
    GoogleBusinessProfile.deleteMany(), RolePermission.deleteMany(),
  ]);
  logger.info('✓ Collections cleared');

  // ══════════════════════════════════════════════════
  //  USERS
  // ══════════════════════════════════════════════════
  const admin   = await User.create({ name:'Super Admin',          email:'amold88@gmail.com',  password:'Shreyanshi@2026',    role:'super_admin',         phone:'+91 9800000001', department:'Administration', twoFAEnabled:false });
  const manager = await User.create({ name:'Rahul Verma',          email:'manager@mos.com',  password:'Manager@123',  role:'admin',               phone:'+91 9800000002', department:'Marketing', createdBy:admin._id });
  const boss    = await User.create({ name:'Anjali Sharma',         email:'boss@mos.com',     password:'Boss@123',     role:'management',          phone:'+91 9800000003', department:'Executive', createdBy:admin._id });
  const exec1   = await User.create({ name:'Priya Patel',          email:'priya@mos.com',    password:'Exec@123',     role:'marketing_executive', phone:'+91 9800000004', department:'Marketing', createdBy:admin._id });
  const exec2   = await User.create({ name:'Rohit Kumar',          email:'rohit@mos.com',    password:'Exec@123',     role:'marketing_executive', phone:'+91 9800000005', department:'Sales', createdBy:admin._id });
  const designer= await User.create({ name:'Meera Design',         email:'designer@mos.com', password:'Design@123',   role:'designer',            phone:'+91 9800000006', department:'Creative', createdBy:admin._id });

  logger.info('✓ Users created (6)');

  // ══════════════════════════════════════════════════
  //  COMPANY SETTINGS
  // ══════════════════════════════════════════════════
  await CompanySettings.insertMany([
    { key:'company_name',          value:'Marketing Solutions Pvt Ltd', group:'company',       label:'Company Name',        type:'string', updatedBy:admin._id },
    { key:'company_email',         value:'contact@marketingsolutions.com', group:'company',    label:'Company Email',       type:'string', updatedBy:admin._id },
    { key:'company_phone',         value:'+91 98765 43210',             group:'company',       label:'Company Phone',       type:'string', updatedBy:admin._id },
    { key:'company_website',       value:'https://www.marketingsolutions.com', group:'company',label:'Company Website',     type:'string', updatedBy:admin._id },
    { key:'company_address',       value:'304, Business Hub, Andheri East, Mumbai 400069', group:'company', label:'Company Address', type:'string', updatedBy:admin._id },
    { key:'timezone',              value:'Asia/Kolkata',                group:'reporting',     label:'Timezone',            type:'string', updatedBy:admin._id },
    { key:'currency',              value:'INR',                         group:'reporting',     label:'Currency',            type:'string', updatedBy:admin._id },
    { key:'default_report_period', value:'last_30_days',                group:'reporting',     label:'Default Report Period',type:'string',updatedBy:admin._id },
    { key:'attribution_model',     value:'lead_created',                group:'reporting',     label:'Attribution Model',   type:'string', updatedBy:admin._id },
    { key:'fiscal_year_start',     value:'04',                          group:'reporting',     label:'Fiscal Year Start',   type:'string', updatedBy:admin._id },
    { key:'notify_new_enquiry',    value:true,                          group:'notifications', label:'Notify New Enquiry',  type:'boolean',updatedBy:admin._id },
    { key:'notify_lead_assigned',  value:true,                          group:'notifications', label:'Notify Lead Assigned',type:'boolean',updatedBy:admin._id },
    { key:'notify_follow_up',      value:true,                          group:'notifications', label:'Notify Follow-up',    type:'boolean',updatedBy:admin._id },
    { key:'notify_report_ready',   value:true,                          group:'notifications', label:'Notify Report Ready', type:'boolean',updatedBy:admin._id },
    { key:'session_timeout_hours', value:24,                            group:'security',      label:'Session Timeout (hrs)',type:'number',updatedBy:admin._id },
    { key:'max_login_attempts',    value:5,                             group:'security',      label:'Max Login Attempts',  type:'number', updatedBy:admin._id },
    { key:'primary_color',         value:'#142B45',                     group:'appearance',    label:'Primary Color',       type:'color',  updatedBy:admin._id },
    { key:'accent_color',          value:'#16A6A1',                     group:'appearance',    label:'Accent Color',        type:'color',  updatedBy:admin._id },
  ]);
  logger.info('✓ Company settings created');

  // ══════════════════════════════════════════════════
  //  CAMPAIGNS
  // ══════════════════════════════════════════════════
  const camps = await Campaign.insertMany([
    { name:'Diwali Sale 2025',         channel:'meta_ads',       status:'completed', approvedBudget:200000, actualSpend:195000, targetLeads:5000, actualLeads:4200, qualifiedLeads:1400, conversions:700,  revenue:3500000, impressions:850000, clicks:34000, startDate:daysAgo(80), endDate:daysAgo(50), utmCampaign:'diwali_2025',       createdBy:admin._id },
    { name:'Summer Sale 2025',         channel:'meta_ads',       status:'active',    approvedBudget:150000, actualSpend:120000, targetLeads:3000, actualLeads:2450, qualifiedLeads:820,  conversions:420,  revenue:2100000, impressions:450000, clicks:18000, startDate:daysAgo(45), endDate:daysAgo(0),  utmCampaign:'summer_2025',       createdBy:admin._id },
    { name:'Google Search Growth Q4',  channel:'google_ads',     status:'active',    approvedBudget:100000, actualSpend:85000,  targetLeads:2000, actualLeads:1980, qualifiedLeads:610,  conversions:310,  revenue:1550000, impressions:280000, clicks:14000, startDate:daysAgo(45), endDate:daysAgo(0),  utmCampaign:'google_q4_2025',    createdBy:admin._id },
    { name:'B2B LinkedIn Campaign Q4', channel:'linkedin_ads',   status:'active',    approvedBudget:80000,  actualSpend:65000,  targetLeads:1500, actualLeads:1240, qualifiedLeads:420,  conversions:210,  revenue:1050000, impressions:120000, clicks:4800,  startDate:daysAgo(30), endDate:daysAgo(0),  utmCampaign:'linkedin_b2b_q4',   createdBy:admin._id },
    { name:'Email Newsletter Oct 2025',channel:'email_marketing', status:'completed', approvedBudget:20000,  actualSpend:18000,  targetLeads:500,  actualLeads:380,  qualifiedLeads:120,  conversions:60,   revenue:300000,  startDate:daysAgo(45), endDate:daysAgo(15), createdBy:admin._id },
    { name:'SEO Content Strategy Q4',  channel:'seo',            status:'active',    approvedBudget:50000,  actualSpend:35000,  targetLeads:1000, actualLeads:650,  qualifiedLeads:200,  conversions:100,  revenue:500000,  startDate:daysAgo(90), endDate:daysAgo(0),  createdBy:admin._id },
    { name:'Instagram Reels Campaign', channel:'social_media',   status:'active',    approvedBudget:40000,  actualSpend:28000,  targetLeads:800,  actualLeads:420,  qualifiedLeads:140,  conversions:70,   revenue:350000,  startDate:daysAgo(20), endDate:daysAgo(0),  createdBy:admin._id },
    { name:'Google Display Awareness', channel:'google_ads',     status:'paused',    approvedBudget:60000,  actualSpend:42000,  targetLeads:1200, actualLeads:680,  qualifiedLeads:180,  conversions:85,   revenue:425000,  impressions:600000, clicks:9000, startDate:daysAgo(60), endDate:daysAgo(10), createdBy:admin._id },
  ]);
  logger.info(`✓ Campaigns created (${camps.length})`);

  // ══════════════════════════════════════════════════
  //  MARKETING EXPENSES — 6 months
  // ══════════════════════════════════════════════════
  const expData = [];
  for (let m = 0; m < 6; m++) {
    const date = daysAgo(m * 30);
    [
      { channel:'meta_ads',       amount: rnd(80000,150000) },
      { channel:'google_ads',     amount: rnd(60000,100000) },
      { channel:'linkedin_ads',   amount: rnd(40000,80000)  },
      { channel:'email_marketing',amount: rnd(10000,25000)  },
      { channel:'seo',            amount: rnd(20000,50000)  },
      { channel:'social_media',   amount: rnd(15000,40000)  },
    ].forEach(e => expData.push({ ...e, date, campaign:camps[0]._id, description:`${e.channel} spend — ${fmtD(date)}`, createdBy:admin._id }));
  }
  await MarketingExpense.insertMany(expData);
  logger.info('✓ Marketing expenses created (36)');

  // ══════════════════════════════════════════════════
  //  LEADS — 150 dummy records
  // ══════════════════════════════════════════════════
  const NAMES    = ['Priya Patel','Amit Shah','Sunita Joshi','Ravi Kumar','Meena Sharma','Deepak Verma','Anjali Singh','Vikram Nair','Pooja Desai','Mohit Gupta','Kavya Reddy','Suresh Pillai','Nisha Agarwal','Rohit Khanna','Divya Menon','Arjun Bose','Sakshi Jain','Tarun Malhotra','Rekha Nair','Abhishek Roy','Sonal Mehta','Gaurav Tiwari','Ritu Sharma','Manish Pandey','Swati Gupta','Ajay Rawat','Neha Kapoor','Sanjay Mishra','Preethi Iyer','Kiran Rao'];
  const COMPANIES= ['TechCorp Pvt Ltd','Global Exports Ltd','InnovateMart','FutureWorks Pvt Ltd','DigitalHub Solutions','EcoSolutions India','SmartBiz Technologies','ProTech Systems','SwiftCommerce','NexaGroup India','AlphaIndia Corp','BetaSystems Pvt Ltd','GammaCorp','DeltaTech India','EpsilonWorks','ZetaCommerce','EtaDigital','ThetaTech','IotaSoft','KappaWorks'];
  const SOURCES  = ['meta_ads','google_ads','linkedin','website','referral','phone','whatsapp','indiamart','email','seo_organic','google_business','walk_in','manual'];
  const CHANNELS = ['meta_ads','google_ads','linkedin_ads','email_marketing','seo','social_media','direct','other'];
  const STATUSES = ['new','verified','assigned','contacted','follow_up_pending','qualified','quotation_preparation','quotation_sent','negotiation','converted','lost','on_hold'];
  const PRODUCTS = ['Digital Marketing Services','SEO Package','Social Media Management','Google Ads Management','Lead Generation System','Marketing Automation','CRM Software','Content Marketing','Email Marketing','Performance Marketing'];
  const CITIES   = ['Mumbai','Delhi','Bangalore','Chennai','Pune','Hyderabad','Ahmedabad','Kolkata','Jaipur','Surat'];
  const STATES   = ['Maharashtra','Delhi','Karnataka','Tamil Nadu','Maharashtra','Telangana','Gujarat','West Bengal','Rajasthan','Gujarat'];

  const leadsData = Array.from({ length:150 }, (_, i) => {
    const status  = STATUSES[i % STATUSES.length];
    const isConv  = status === 'converted';
    const srcIdx  = i % SOURCES.length;
    const daysOld = rnd(0, 90);
    return {
      customerName:    NAMES[i % NAMES.length],
      companyName:     COMPANIES[i % COMPANIES.length],
      email:           `lead${i+1}@${COMPANIES[i%COMPANIES.length].split(' ')[0].toLowerCase()}.com`,
      mobile:          `9${rnd(100000000,999999999)}`,
      whatsapp:        i % 3 === 0 ? `9${rnd(100000000,999999999)}` : undefined,
      source:          SOURCES[srcIdx],
      marketingChannel:CHANNELS[i % CHANNELS.length],
      campaignId:      camps[i % camps.length]._id,
      campaignName:    camps[i % camps.length].name,
      campaignName:    camps[i % camps.length].name,
      status,
      priority:        ['low','medium','high','urgent'][i % 4],
      isConverted:     isConv,
      convertedAt:     isConv ? daysAgo(rnd(0,30)) : undefined,
      conversionValue: isConv ? rnd(50000, 500000) : 0,
      assignedTo:      i % 4 === 0 ? exec1._id : i % 4 === 1 ? exec2._id : null,
      assignedAt:      i % 2 === 0 ? daysAgo(rnd(0, daysOld)) : undefined,
      nextFollowUp:    ['follow_up_pending','contacted'].includes(status) ? new Date(Date.now() + rnd(1,7) * 24*3600*1000) : undefined,
      enquiryDate:     daysAgo(daysOld),
      city:            CITIES[i % CITIES.length],
      state:           STATES[i % STATES.length],
      country:         'India',
      productService:  PRODUCTS[i % PRODUCTS.length],
      description:     `Enquiry for ${PRODUCTS[i%PRODUCTS.length]}. Need detailed pricing and implementation timeline.`,
      expectedBudget:  rnd(50000, 1000000),
      remarks:         i % 5 === 0 ? 'Hot lead — follow up immediately' : i % 7 === 0 ? 'Looking for Q1 implementation' : undefined,
      utmSource:       SOURCES[srcIdx],
      utmMedium:       ['cpc','organic','email','social','direct'][i % 5],
      utmCampaign:     camps[i % camps.length].utmCampaign || 'general',
      landingPage:     [`/services/digital-marketing`,`/products/seo`,`/contact`,`/pricing`,`/services`][i % 5],
      dataSource:      ['manual','csv','webhook','api'][i % 4],
      createdBy:       admin._id,
      isDuplicate:     false,
    };
  });

  const leads = await Lead.insertMany(leadsData);
  logger.info(`✓ Leads created (${leads.length})`);

  // Lead Activities
  const actData = [];
  leads.slice(0, 50).forEach((lead, i) => {
    actData.push({ lead:lead._id, type:'created',        note:'Lead created',                    performedBy:admin._id,  createdAt:lead.enquiryDate });
    if (lead.assignedTo) actData.push({ lead:lead._id, type:'assigned', note:`Assigned to team`, performedBy:admin._id });
    if (['contacted','qualified','converted'].includes(lead.status))
      actData.push({ lead:lead._id, type:'call', note:'Initial call completed. Customer interested.', performedBy:lead.assignedTo||admin._id });
    if (lead.isConverted)
      actData.push({ lead:lead._id, type:'converted', note:`Deal closed — ₹${lead.conversionValue?.toLocaleString('en-IN')}`, performedBy:lead.assignedTo||admin._id });
  });
  await LeadActivity.insertMany(actData);
  logger.info(`✓ Lead activities created (${actData.length})`);

  // ══════════════════════════════════════════════════
  //  META ADS REPORTS — 60 days
  // ══════════════════════════════════════════════════
  const metaData = [];
  for (let d = 0; d < 60; d++) {
    const spent  = rnd(3000, 8000);
    const impr   = rnd(10000, 50000);
    const clicks = rnd(300, 1500);
    const leads2 = rnd(10, 80);
    metaData.push({
      reportDate:     daysAgo(d),
      campaign:       camps[d % 2]._id,
      campaignName:   camps[d % 2].name,
      adSet:          ['Audience A — 25-45 Mumbai','Audience B — Lookalike','Audience C — Retargeting'][d % 3],
      adName:         [`Creative V${d%3+1} — Single Image`,`Video Ad — 15s`,`Carousel Ad`][d % 3],
      status:         'active',
      dailyBudget:    rnd(3000, 8000),
      totalBudget:    150000,
      amountSpent:    spent,
      impressions:    impr,
      reach:          Math.round(impr * 0.72),
      frequency:      parseFloat((impr / Math.round(impr * 0.72)).toFixed(2)),
      linkClicks:     clicks,
      ctr:            parseFloat(((clicks / impr) * 100).toFixed(2)),
      cpc:            parseFloat((spent / clicks).toFixed(2)),
      cpm:            parseFloat((spent / (impr / 1000)).toFixed(2)),
      leads:          leads2,
      landingPageViews:Math.round(clicks * 0.75),
      conversions:    Math.round(leads2 * 0.3),
      costPerLead:    parseFloat((spent / leads2).toFixed(2)),
      costPerConversion:parseFloat((spent / Math.max(1, Math.round(leads2 * 0.3))).toFixed(2)),
      postEngagement: rnd(500, 5000),
      targetLocation: ['Mumbai, Maharashtra','Delhi NCR','Bangalore, Karnataka','Pan India'][d % 4],
      targetAudience: ['Business Owners 25-45','Marketers 28-50','Decision Makers'][d % 3],
      placement:      ['Facebook Feed','Instagram Feed','Instagram Stories','Audience Network'][d % 4],
      dataSource:     'manual',
      createdBy:      admin._id,
    });
  }
  await MetaAdsReport.insertMany(metaData);
  logger.info('✓ Meta Ads reports created (60)');

  // ══════════════════════════════════════════════════
  //  GOOGLE ADS REPORTS — 60 days
  // ══════════════════════════════════════════════════
  const googleData = [];
  for (let d = 0; d < 60; d++) {
    const spent    = rnd(2000, 6000);
    const clicks   = rnd(200, 1000);
    const impr     = clicks * rnd(10, 30);
    const conv     = rnd(5, 40);
    googleData.push({
      reportDate:        daysAgo(d),
      campaign:          camps[2]._id,
      campaignName:      camps[2].name,
      campaignType:      ['search','display','pmax'][d % 3],
      status:            'enabled',
      budget:            rnd(3000, 6000),
      amountSpent:       spent,
      impressions:       impr,
      clicks,
      ctr:               parseFloat(((clicks / impr) * 100).toFixed(2)),
      avgCpc:            parseFloat((spent / clicks).toFixed(2)),
      conversions:       conv,
      conversionRate:    parseFloat(((conv / clicks) * 100).toFixed(2)),
      costPerConversion: parseFloat((spent / conv).toFixed(2)),
      searchImprShare:   rnd(45, 85),
      qualityScore:      rnd(6, 10),
      topKeywords:       [
        { keyword:'digital marketing services india', clicks:rnd(20,100), impressions:rnd(500,2000), ctr:parseFloat((rnd(5,15)/10).toFixed(2)), avgCpc:rnd(50,200) },
        { keyword:'lead generation company',           clicks:rnd(15,80),  impressions:rnd(400,1500), ctr:parseFloat((rnd(4,12)/10).toFixed(2)), avgCpc:rnd(60,220) },
        { keyword:'marketing automation software',     clicks:rnd(10,60),  impressions:rnd(300,1200), ctr:parseFloat((rnd(3,10)/10).toFixed(2)), avgCpc:rnd(80,250) },
      ],
      createdBy: admin._id,
    });
  }
  await GoogleAdsReport.insertMany(googleData);
  logger.info('✓ Google Ads reports created (60)');

  // ══════════════════════════════════════════════════
  //  EMAIL CAMPAIGNS
  // ══════════════════════════════════════════════════
  await EmailCampaign.insertMany([
    { name:'Diwali Special Offer 2025', subject:'🪔 Exclusive Diwali Deal — Up to 40% Off!', status:'sent', type:'promotional', sentAt:daysAgo(50), totalRecipients:12000, sent:11800, delivered:11500, opened:5750, clicked:1725, bounced:300, unsubscribed:46, replied:120, enquiries:172, conversions:86, openRate:50.0, clickRate:15.0, bounceRate:2.5, utmCampaign:'diwali_email_2025', createdBy:admin._id },
    { name:'October Newsletter',        subject:'Latest in Digital Marketing — October 2025', status:'sent', type:'newsletter', sentAt:daysAgo(45), totalRecipients:8000, sent:7900, delivered:7600, opened:2280, clicked:456, bounced:300, unsubscribed:23, replied:60, enquiries:46, conversions:12, openRate:30.0, clickRate:6.0, bounceRate:3.8, createdBy:admin._id },
    { name:'Product Launch — MOS v2',   subject:'Introducing MOS v2 — Smarter Marketing', status:'sent', type:'promotional', sentAt:daysAgo(30), totalRecipients:10000, sent:9850, delivered:9600, opened:4320, clicked:1296, bounced:250, unsubscribed:38, replied:95, enquiries:130, conversions:65, openRate:45.0, clickRate:13.5, bounceRate:2.5, createdBy:admin._id },
    { name:'Re-engagement Campaign',    subject:'We Miss You — Special Offer Inside', status:'sent', type:'drip', sentAt:daysAgo(15), totalRecipients:5000, sent:4950, delivered:4800, opened:1200, clicked:240, bounced:150, unsubscribed:19, enquiries:24, conversions:8, openRate:25.0, clickRate:5.0, bounceRate:3.0, createdBy:admin._id },
    { name:'December Year-End Sale',    subject:'Year-End Special — Last Chance!', status:'scheduled', type:'promotional', scheduledAt:daysAgo(-5), totalRecipients:15000, createdBy:admin._id },
    { name:'B2B Follow-up Sequence',    subject:'Following Up On Your Query', status:'draft', type:'follow_up', createdBy:admin._id },
  ]);
  logger.info('✓ Email campaigns created (6)');

  // ══════════════════════════════════════════════════
  //  SOCIAL MEDIA POSTS
  // ══════════════════════════════════════════════════
  const platforms = ['instagram','facebook','linkedin','youtube','twitter'];
  const postTypes = ['post','reel','story','video','carousel'];
  const socialData = [];
  for (let d = 0; d < 45; d++) {
    const platform = platforms[d % platforms.length];
    const reach    = rnd(2000, 25000);
    const likes    = rnd(50, 1200);
    const comments = rnd(5, 150);
    const shares   = rnd(10, 300);
    socialData.push({
      platform,
      type:           postTypes[d % postTypes.length],
      status:         'published',
      publishedAt:    daysAgo(d),
      caption:        `📊 ${['Transform your marketing with data-driven insights','Generate more leads with our proven strategies','Boost your ROI with smart digital marketing','Dominate your niche with targeted campaigns','Scale your business with MOS platform'][d % 5]} #marketing #digitalmarketing #leads #MOS #growthhacking`,
      hashtags:       ['#marketing','#digitalmarketing','#leads','#MOS','#business','#growth'],
      postUrl:        `https://www.instagram.com/p/sample${d+1}`,
      reach,
      impressions:    Math.round(reach * 1.4),
      likes,
      comments,
      shares,
      saves:          rnd(20, 400),
      videoViews:     ['youtube','instagram'].includes(platform) ? rnd(500, 15000) : 0,
      linkClicks:     rnd(10, 200),
      engagementRate: parseFloat(((likes+comments+shares)/reach*100).toFixed(2)),
      followersGained:rnd(5, 50),
      approvalStatus: 'approved',
      approvedBy:     manager._id,
      createdBy:      exec1._id,
    });
  }
  await SocialMediaPost.insertMany(socialData);
  logger.info('✓ Social media posts created (45)');

  // ══════════════════════════════════════════════════
  //  SEO PROJECT + KEYWORDS
  // ══════════════════════════════════════════════════
  const seoProject = await SEOProject.create({
    name:'Main Website — marketingsolutions.com',
    domain:'www.marketingsolutions.com',
    status:'active',
    assignedTo:exec1._id,
    healthScore:84,
    indexedPages:312,
    crawlErrors:4,
    brokenLinks:9,
    pageSpeed:71,
    organicClicks:15800,
    organicImpressions:124000,
    avgCtr:12.7,
    avgPosition:7.8,
    organicLeads:142,
    totalBacklinks:1840,
    referringDomains:420,
    reportDate:new Date(),
    notes:'GSC integration pending. Currently updating manually.',
    createdBy:admin._id,
  });

  await SEOKeyword.insertMany([
    { project:seoProject._id, keyword:'digital marketing services india',      currentRanking:3,  previousRanking:5,  searchVolume:12100, difficulty:45, searchIntent:'commercial',    status:'improved', targetUrl:'/services/digital-marketing' },
    { project:seoProject._id, keyword:'lead generation company mumbai',         currentRanking:2,  previousRanking:4,  searchVolume:5400,  difficulty:38, searchIntent:'commercial',    status:'improved', targetUrl:'/services/lead-generation' },
    { project:seoProject._id, keyword:'marketing operating system',             currentRanking:1,  previousRanking:1,  searchVolume:1300,  difficulty:28, searchIntent:'informational', status:'tracking', targetUrl:'/' },
    { project:seoProject._id, keyword:'marketing automation software india',    currentRanking:7,  previousRanking:12, searchVolume:8100,  difficulty:52, searchIntent:'transactional', status:'improved', targetUrl:'/products/automation' },
    { project:seoProject._id, keyword:'crm software small business',            currentRanking:12, previousRanking:9,  searchVolume:9900,  difficulty:58, searchIntent:'transactional', status:'declined', targetUrl:'/products/crm' },
    { project:seoProject._id, keyword:'best marketing dashboard 2025',          currentRanking:5,  previousRanking:5,  searchVolume:2900,  difficulty:35, searchIntent:'commercial',    status:'tracking', targetUrl:'/products/dashboard' },
    { project:seoProject._id, keyword:'how to generate b2b leads india',        currentRanking:4,  previousRanking:8,  searchVolume:6600,  difficulty:42, searchIntent:'informational', status:'improved', targetUrl:'/blog/b2b-leads' },
    { project:seoProject._id, keyword:'indiamart lead management',              currentRanking:6,  previousRanking:10, searchVolume:3200,  difficulty:33, searchIntent:'commercial',    status:'improved', targetUrl:'/integrations/indiamart' },
    { project:seoProject._id, keyword:'google ads management company india',    currentRanking:9,  previousRanking:14, searchVolume:4400,  difficulty:48, searchIntent:'commercial',    status:'improved', targetUrl:'/services/google-ads' },
    { project:seoProject._id, keyword:'facebook ads agency mumbai',             currentRanking:8,  previousRanking:8,  searchVolume:3800,  difficulty:44, searchIntent:'commercial',    status:'tracking', targetUrl:'/services/meta-ads' },
    { project:seoProject._id, keyword:'seo services india affordable',          currentRanking:11, previousRanking:16, searchVolume:7200,  difficulty:55, searchIntent:'commercial',    status:'improved', targetUrl:'/services/seo' },
    { project:seoProject._id, keyword:'email marketing open rate benchmark india',currentRanking:3,previousRanking:7, searchVolume:2100,  difficulty:30, searchIntent:'informational', status:'improved', targetUrl:'/blog/email-marketing-benchmarks' },
  ]);
  logger.info('✓ SEO project + 12 keywords created');

  // ══════════════════════════════════════════════════
  //  NOTIFICATIONS
  // ══════════════════════════════════════════════════
  await Notification.insertMany([
    { recipient:admin._id,   type:'new_enquiry',          title:'New Enquiry — TechCorp Pvt Ltd',         message:'Priya Patel from TechCorp submitted an enquiry for Digital Marketing Services',  priority:'high',   isRead:false, link:'/leads',       createdAt:daysAgo(0) },
    { recipient:admin._id,   type:'lead_converted',       title:'🎉 Lead Converted — ₹2,50,000',          message:'Amit Shah from Global Exports converted. Revenue: ₹2,50,000',                   priority:'medium', isRead:false, link:'/leads',       createdAt:daysAgo(0) },
    { recipient:admin._id,   type:'report_generated',     title:'Monthly Report Ready',                    message:'November 2025 Marketing Report has been generated and is ready for download',   priority:'low',    isRead:true,  link:'/reports',     createdAt:daysAgo(1) },
    { recipient:admin._id,   type:'api_sync_failure',     title:'⚠️ Meta Ads API Warning',               message:'Meta Ads API not configured. Add META_ACCESS_TOKEN to .env to enable live sync', priority:'high',   isRead:false, link:'/settings',    createdAt:daysAgo(1) },
    { recipient:exec1._id,   type:'lead_assigned',        title:'Lead Assigned to You',                   message:'Ravi Kumar from FutureWorks has been assigned to you. Follow up within 24 hrs', priority:'high',   isRead:false, link:'/leads',       createdAt:daysAgo(0) },
    { recipient:exec1._id,   type:'follow_up_due',        title:'⏰ 3 Follow-ups Due Today',              message:'You have 3 pending follow-ups due today. Check your lead pipeline.',              priority:'urgent', isRead:false, link:'/leads',       createdAt:daysAgo(0) },
    { recipient:exec2._id,   type:'lead_assigned',        title:'New Lead — IndiaMART',                   message:'Meena Sharma from EcoSolutions sent enquiry via IndiaMART. High priority.',      priority:'high',   isRead:false, link:'/leads',       createdAt:daysAgo(0) },
    { recipient:boss._id,    type:'monthly_report_ready', title:'Executive Report Available',              message:'Your November 2025 Executive Summary is ready. Total ROAS: 5.37x',              priority:'medium', isRead:false, link:'/management',  createdAt:daysAgo(1) },
    { recipient:boss._id,    type:'lead_converted',       title:'Q4 Conversion Milestone',                message:'150 leads converted this quarter. Revenue attributed: ₹75 Lakhs',               priority:'medium', isRead:true,  link:'/management',  createdAt:daysAgo(2) },
    { recipient:admin._id,   type:'system_alert',         title:'Data Quality Alert',                     message:'2.3% duplicate leads detected in last CSV import. Review Data Quality dashboard', priority:'medium', isRead:true,  link:'/reports',     createdAt:daysAgo(3) },
    { recipient:exec1._id,   type:'campaign_report',      title:'Meta Campaign Report Ready',              message:'Summer Sale 2025 campaign monthly report is ready for review',                   priority:'low',    isRead:true,  link:'/meta-ads',    createdAt:daysAgo(5) },
    { recipient:admin._id,   type:'new_enquiry',          title:'New Lead — Google Ads',                  message:'Deepak Verma from SmartBiz clicked your Google Search ad and submitted enquiry', priority:'high',   isRead:true,  link:'/leads',       createdAt:daysAgo(5) },
  ]);
  logger.info('✓ Notifications created (12)');

  // ══════════════════════════════════════════════════
  //  ROLES & PERMISSIONS (defaults — editable from the Roles page)
  // ══════════════════════════════════════════════════
  await RolePermission.insertMany(DEFAULT_ROLES.map(r => ({ ...r, updatedBy: admin._id })));
  logger.info('✓ Role permissions created (5 roles)');

  // ══════════════════════════════════════════════════
  //  MARKETING TEAM
  // ══════════════════════════════════════════════════
  await TeamMember.insertMany([
    { user:manager._id,  designation:'Marketing Manager',    department:'marketing', joiningDate:daysAgo(700), skills:['Campaign Strategy','Meta Ads','Reporting'],   targets:{ monthlyLeads:0,   monthlyConversions:0,  monthlyRevenue:0 },       createdBy:admin._id },
    { user:exec1._id,    designation:'Senior Executive',     department:'marketing', joiningDate:daysAgo(420), skills:['Google Ads','SEO','Lead Follow-up'],           targets:{ monthlyLeads:120, monthlyConversions:18, monthlyRevenue:900000 },  reportingTo:manager._id, createdBy:admin._id },
    { user:exec2._id,    designation:'Sales Executive',      department:'sales',     joiningDate:daysAgo(250), skills:['IndiaMART','Cold Calling','CRM'],              targets:{ monthlyLeads:100, monthlyConversions:15, monthlyRevenue:750000 },  reportingTo:manager._id, createdBy:admin._id },
    { user:designer._id, designation:'Graphic Designer',     department:'design',    joiningDate:daysAgo(300), skills:['Photoshop','Illustrator','Video Editing'],     targets:{ monthlyLeads:0,   monthlyConversions:0,  monthlyRevenue:0 },       reportingTo:manager._id, createdBy:admin._id },
  ]);
  logger.info('✓ Team members created (4)');

  // ══════════════════════════════════════════════════
  //  TASKS — every status, so the full verification flow + leaderboard is visible
  // ══════════════════════════════════════════════════
  const T = (title, description, category, priority, assignee, by, dueIn, status, extra = {}) =>
    ({ title, description, category, priority, assignedTo:assignee._id, assignedBy:by._id, dueDate:daysAgo(-dueIn), status, maxScore:10, ...extra });

  // dueDate is placed AFTER completedAt for on-time tasks and BEFORE it for late ones,
  // so the leaderboard's "on-time %" shows realistic numbers.
  const verified = (score, note, doneDaysAgo, late = false) => ({
    dueDate: late ? daysAgo(doneDaysAgo + 2) : daysAgo(doneDaysAgo),
    status:'verified', startedAt:daysAgo(doneDaysAgo+2), completedAt:daysAgo(doneDaysAgo+0.5), verifiedAt:daysAgo(doneDaysAgo),
    verifiedBy:manager._id, scoreAwarded:score, verificationNote:note, completionNote:'Completed as per brief. Details shared in the team channel.',
  });

  await Task.insertMany([
    // ── Verified (these build the leaderboard) ──
    T('Follow up with 20 Diwali enquiries','Call every enquiry from the Diwali campaign and update lead status.','lead_followup','high',exec1,manager,-12,'verified', verified(10,'Excellent — all 20 contacted and notes updated.',10)),
    T('Weekly Meta Ads performance report','Prepare the weekly Meta Ads report with CPL and ROAS.','reporting','medium',exec1,manager,-8,'verified', verified(9,'Good report, add trend lines next time.',7)),
    T('Optimise Google Ads negative keywords','Review search terms and add negative keywords.','campaign','medium',exec1,manager,-5,'verified', verified(8,'Saved around 12% wasted spend. Nice.',4)),
    T('Clean IndiaMART duplicate leads','Merge duplicate leads from the last import.','lead_followup','medium',exec2,manager,-9,'verified', verified(7,'Done, a couple of duplicates were missed.',8)),
    T('Call back 15 quotation-pending leads','Follow up on all quotation_sent leads.','lead_followup','high',exec2,manager,-6,'verified', verified(6,'Completed late but results were good.',3,true)),
    T('Design 5 Diwali Instagram posts','Create 5 festival posts as per the brand guide.','design','high',designer,manager,-11,'verified', verified(10,'Beautiful work, approved by the client.',9)),
    T('Redesign website hero banner','New hero banner 1920x800 for the homepage.','design','medium',designer,manager,-7,'verified', verified(9,'Great, minor spacing tweak applied.',6)),

    // ── Awaiting verification (manager's queue) ──
    T('Write 4 SEO blog outlines','Outlines for the Q1 content calendar.','content','medium',exec1,manager,2,'pending_verification',
      { startedAt:daysAgo(3), completedAt:daysAgo(0.2), completionNote:'4 outlines ready in Google Drive /SEO/Q1-outlines. Keywords + word counts included.' }),
    T('Prepare LinkedIn B2B ad creatives list','List of creative sizes + copy for the B2B campaign.','campaign','high',exec2,manager,1,'pending_verification',
      { startedAt:daysAgo(2), completedAt:daysAgo(0.3), completionNote:'Sheet shared with sizes, headlines and CTAs for 6 ad variants.' }),

    // ── Rejected (needs resubmit) ──
    T('Update Google Business listing photos','Upload 10 new photos and reply to pending reviews.','content','low',exec1,manager,3,'rejected',
      { startedAt:daysAgo(4), completedAt:daysAgo(1), completionNote:'Uploaded photos and replied to reviews.',
        rejectionReason:'Only 6 photos uploaded and 3 reviews still unanswered. Please complete and resubmit.', resubmitCount:1 }),

    // ── In progress / pending / overdue ──
    T('Run A/B test on Meta lead form','Test short form vs long form for 5 days.','campaign','high',exec2,manager,4,'in_progress', { startedAt:daysAgo(1) }),
    T('Create December Year-End email template','Responsive HTML email for the year-end sale.','design','urgent',designer,manager,2,'in_progress', { startedAt:daysAgo(1) }),
    T('Monthly SEO ranking update','Update keyword rankings sheet for all 12 tracked keywords.','seo','medium',exec1,manager,6,'pending'),
    T('Collect testimonials for landing page','Get 3 client testimonials with photos.','content','low',exec2,manager,9,'pending'),
    T('Submit November marketing expense sheet','Reconcile all channel spends for November.','admin','high',exec1,manager,-2,'pending'),   // overdue
  ].map(t => ({ ...t, comments:[{ text:`Task assigned`, by:manager._id, isSystem:true }] })));
  logger.info('✓ Tasks created (14) — 7 verified, 2 awaiting verification, 1 rejected');

  // ══════════════════════════════════════════════════
  //  CREATIVE REQUESTS — every workflow state
  // ══════════════════════════════════════════════════
  const H = (status, note, by, at) => ({ status, note, by:by._id, at });
  await CreativeRequest.insertMany([
    { title:'Summer Sale — Facebook Feed Banner', platform:'meta_ads', type:'banner', dimensions:'1080x1080 px', aspectRatio:'1:1', fileFormat:'JPG, PNG', quantity:3, contentCopy:'Headline: SUMMER SALE up to 40% OFF. CTA: Shop Now. Colors: navy + teal.', deadline:daysAgo(-3), priority:'high', status:'requested', requestedBy:exec1._id,
      history:[ H('requested','Request created',exec1,daysAgo(1)) ] },
    { title:'Google Display — Remarketing Banners', platform:'google_ads', type:'banner', dimensions:'300x250, 728x90, 160x600', fileFormat:'PNG', quantity:3, contentCopy:'Remarketing for website visitors. CTA: Get Free Quote.', deadline:daysAgo(-5), priority:'medium', status:'assigned', requestedBy:exec1._id, assignedDesigner:designer._id, assignedAt:daysAgo(1),
      history:[ H('requested','Request created',exec1,daysAgo(2)), H('assigned','Assigned to Meera Design',manager,daysAgo(1)) ] },
    { title:'Instagram Reel Cover Set', platform:'instagram', type:'reel', dimensions:'1080x1920 px', aspectRatio:'9:16', fileFormat:'JPG', quantity:5, contentCopy:'Covers for 5 educational reels. Brand font + teal highlight.', deadline:daysAgo(-2), priority:'urgent', status:'in_progress', requestedBy:exec2._id, assignedDesigner:designer._id, assignedAt:daysAgo(2),
      history:[ H('requested','Request created',exec2,daysAgo(3)), H('assigned','Assigned to Meera Design',manager,daysAgo(2)), H('in_progress','Work started',designer,daysAgo(1)) ] },
    { title:'LinkedIn Carousel — B2B Case Study', platform:'linkedin_ads', type:'carousel', dimensions:'1080x1080 px', aspectRatio:'1:1', fileFormat:'PDF, PNG', quantity:1, contentCopy:'6-slide carousel: problem, approach, results (+212% leads).', deadline:daysAgo(-1), priority:'high', status:'draft_submitted', requestedBy:exec1._id, assignedDesigner:designer._id, assignedAt:daysAgo(4),
      history:[ H('requested','Request created',exec1,daysAgo(5)), H('assigned','Assigned to Meera Design',manager,daysAgo(4)), H('in_progress','Work started',designer,daysAgo(3)), H('draft_submitted','Draft ready — Figma link shared in chat.',designer,daysAgo(0.3)) ] },
    { title:'Website Hero Banner — December Offer', platform:'website', type:'banner', dimensions:'1920x800 px', fileFormat:'JPG, WebP', quantity:1, contentCopy:'Year-End Offer. Keep it clean and minimal.', deadline:daysAgo(-4), priority:'medium', status:'changes_requested', revisionNotes:'Logo too small and the CTA button colour does not match the brand teal. Please fix.', revisionCount:1, requestedBy:exec1._id, assignedDesigner:designer._id, assignedAt:daysAgo(5),
      history:[ H('requested','Request created',exec1,daysAgo(6)), H('assigned','Assigned to Meera Design',manager,daysAgo(5)), H('draft_submitted','First draft',designer,daysAgo(2)), H('changes_requested','Logo too small and the CTA button colour does not match the brand teal. Please fix.',manager,daysAgo(1)) ] },
    { title:'Diwali Festival Post Set', platform:'social_media', type:'image', dimensions:'1080x1350 px', aspectRatio:'4:5', fileFormat:'JPG', quantity:5, contentCopy:'5 festive posts. Warm gold palette.', deadline:daysAgo(10), priority:'high', status:'approved', requestedBy:exec1._id, assignedDesigner:designer._id, assignedAt:daysAgo(14), approvedBy:manager._id, approvedAt:daysAgo(9),
      history:[ H('requested','Request created',exec1,daysAgo(15)), H('assigned','Assigned to Meera Design',manager,daysAgo(14)), H('draft_submitted','All 5 posts ready',designer,daysAgo(10)), H('approved','Approved — great work!',manager,daysAgo(9)) ] },
  ]);
  logger.info('✓ Creative requests created (6) — one in every workflow stage');

  // ══════════════════════════════════════════════════
  //  GOOGLE BUSINESS PROFILES
  // ══════════════════════════════════════════════════
  await GoogleBusinessProfile.insertMany([
    { businessName:'Marketing Solutions — Andheri HQ', category:'Marketing Agency', location:'Andheri East, Mumbai', address:'304, Business Hub, Andheri East, Mumbai 400069', phone:'+91 98765 43210', website:'https://www.marketingsolutions.com', profileUrl:'https://maps.google.com/?cid=1234567890', status:'active', assignedManager:manager._id, profileViews:18420, searchViews:12100, mapsViews:6320, websiteClicks:1480, phoneCalls:392, directionRequests:517, totalReviews:186, avgRating:4.6, reviewsReplied:171, photosCount:64, postsCount:28, createdBy:admin._id },
    { businessName:'Marketing Solutions — Pune Branch', category:'Marketing Agency', location:'Hinjewadi, Pune', address:'Plot 12, Rajiv Gandhi Infotech Park, Hinjewadi, Pune 411057', phone:'+91 98765 43211', website:'https://www.marketingsolutions.com/pune', status:'active', assignedManager:exec1._id, profileViews:7210, searchViews:4980, mapsViews:2230, websiteClicks:640, phoneCalls:158, directionRequests:201, totalReviews:74, avgRating:4.3, reviewsReplied:60, photosCount:31, postsCount:12, createdBy:admin._id },
  ]);
  logger.info('✓ Google Business profiles created (2)');

  // Task / creative notifications for the demo users
  await Notification.insertMany([
    { recipient:manager._id, type:'task_submitted', title:'Task Awaiting Verification', message:'"Write 4 SEO blog outlines" was submitted by Priya Patel. Verify it to close the task and award points.', priority:'high', isRead:false, link:'/tasks' },
    { recipient:manager._id, type:'task_submitted', title:'Task Awaiting Verification', message:'"Prepare LinkedIn B2B ad creatives list" was submitted by Rohit Kumar.', priority:'high', isRead:false, link:'/tasks' },
    { recipient:manager._id, type:'creative_approval', title:'Creative Draft Ready for Review', message:'Draft for "LinkedIn Carousel — B2B Case Study" was submitted by Meera Design.', priority:'high', isRead:false, link:'/creatives' },
    { recipient:exec1._id,   type:'task_rejected', title:'Task Rejected', message:'"Update Google Business listing photos" was rejected: Only 6 photos uploaded and 3 reviews still unanswered. Please fix and resubmit.', priority:'high', isRead:false, link:'/tasks' },
    { recipient:designer._id,type:'creative_approval', title:'Creative Revision Requested', message:'Revision #1 for "Website Hero Banner — December Offer": Logo too small and CTA colour does not match.', priority:'high', isRead:false, link:'/creatives' },
  ]);

  // ══════════════════════════════════════════════════
  //  PRINT CREDENTIALS
  // ══════════════════════════════════════════════════
  logger.info('');
  logger.info('═══════════════════════════════════════════════════');
  logger.info('  ✅  MOS Database Seeded Successfully!');
  logger.info('═══════════════════════════════════════════════════');
  logger.info('');
  logger.info('  LOGIN CREDENTIALS:');
  logger.info('  ─────────────────────────────────────────────────');
  logger.info('  Super Admin  :  admin@mos.com       /  Admin@123');
  logger.info('  Manager      :  manager@mos.com     /  Manager@123');
  logger.info('  Boss/Director:  boss@mos.com        /  Boss@123');
  logger.info('  Executive 1  :  priya@mos.com       /  Exec@123');
  logger.info('  Executive 2  :  rohit@mos.com       /  Exec@123');
  logger.info('  Designer     :  designer@mos.com    /  Design@123');
  logger.info('  ─────────────────────────────────────────────────');
  logger.info('');
  logger.info('  DUMMY DATA:');
  logger.info('  ─────────────────────────────────────────────────');
  logger.info('  Leads        :  150');
  logger.info('  Campaigns    :  8');
  logger.info('  Meta Reports :  60 days');
  logger.info('  Google Reports: 60 days');
  logger.info('  Email Campaigns: 6');
  logger.info('  Social Posts :  45');
  logger.info('  SEO Keywords :  12');
  logger.info('  Notifications:  12');
  logger.info('  Expenses     :  36 (6 months)');
  logger.info('  Team Members :  4   |  Tasks: 14  |  Creatives: 6  |  GBP: 2');
  logger.info('═══════════════════════════════════════════════════');

  process.exit(0);
};

seed().catch(err => { logger.error(err); process.exit(1); });
