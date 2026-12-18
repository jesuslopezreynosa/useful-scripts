// ==UserScript==
// @name         JLR - Search Results Filter (uBlacklist Port) [WIP]
// @namespace    https://github.com/jesuslopezreynosa/useful-scripts
// @version      0.1.0b
// @description  Hides matching search results across Google, Bing, DuckDuckGo, Brave, Startpage, Ecosia, and Kagi using rules ported from personal.txt.
// @match        *://*.google.com/search*
// @match        *://*.google.*/search*
// @match        *://www.bing.com/search*
// @match        *://duckduckgo.com/*
// @match        *://search.brave.com/search*
// @match        *://*.startpage.com/*
// @match        *://www.ecosia.org/search*
// @match        *://kagi.com/search*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
    'use strict';

    const CONFIG = Object.freeze({
        // Conservative default: avoids broad TLDs (.ai, .news, .site, .store, .tools, .cn, .ru, etc.)
        // and generic host substrings (daily, globe, herald, disney, quora) unless explicitly enabled.
        enableBroadTlds: false,
        enableHostKeywords: false,
        enableTitleKeywords: true,
        enablePathRules: true,
        dedupeExactDomains: true,
        debugBadge: false,
        hiddenAttr: 'data-serp-blocked',
        reasonAttr: 'data-serp-block-reason',
    });

    const PATH_RULES = Object.freeze([
        { hostSuffix: 'reddit.com', pathPrefix: '/r/sacramento/' },
        { hostSuffix: 'eufy.com', pathPrefix: '/blogs/' },
        { hostSuffix: 'imdb.com', pathPrefix: '/news/' },
        { hostSuffix: 'tapo.com', pathPrefix: '/en/news/' },
        { hostSuffix: 'bing.com', pathPrefix: '/news' },
        { hostSuffix: 'instagram.com', pathPrefix: '/p/' },
        { hostSuffix: 'instagram.com', pathPrefix: '/popular/' },
        { hostSuffix: 'instagram.com', pathPrefix: '/reel/' },
    ]);

    const TITLE_KEYWORDS = Object.freeze([
        'adminstration',
        'cbp',
        'christian',
        'conservative',
        'conspiracy',
        'controversy',
        'dei',
        'democrat',
        'digital ocean',
        'election',
        'elon',
        'fbi',
        'federal',
        'geerling',
        'grok',
        'ice',
        'interference',
        'killing',
        'lunduke',
        'maga',
        'musk',
        'noem',
        'omarchy',
        'polls',
        'republican',
        'scientology',
        'shooting',
        'shutdown',
        'spacex',
        'texas',
        'trump',
        'vance',
        'voting',
        'white house',
    ]);

    const HOST_KEYWORDS = Object.freeze([
        'alibaba',
        'aljazeera',
        'apkpure',
        'bloomberg',
        'catholic',
        'ceasefire',
        'conservative',
        'daily',
        'disney',
        'gazette',
        'geerling',
        'globe',
        'grok',
        'herald',
        'huawei',
        'kiwifarms',
        'lunduke',
        'mormon',
        'mynbc',
        'newsmax',
        'newsnow',
        'omarchy',
        'quora',
        'russiatoday',
        'scientology',
        'superpages',
        'swagbucks',
        'trump',
    ]);

    const MULTI_TLD_BASES = Object.freeze([
        '9news',
        'baidu',
        'dmvwaittimes',
        'glassdoor',
        'manual',
        'manuals',
        'manualshelf',
        'manualslib',
        'politico',
        'rt',
        'temu',
        'transferfees',
        'vk',
        'vpncentral',
        'wikihow',
        'yelp',
    ]);

    const BROAD_TLDS = Object.freeze([
        'ai', 'biz', 'bot', 'cf', 'cfd', 'cn', 'dj', 'film', 'ga', 'gop', 'gov.in',
        'gq', 'how', 'icu', 'media', 'ml', 'mov', 'news', 'ng', 'onion', 'republican',
        'ru', 'site', 'store', 'tk', 'tools', 'tz', 'ua', 'work', 'xxx', 'zip',
    ]);

    const RAW_DOMAINS = Object.freeze([
        '1011now.com', '11alive.com', '12onyourside.com', '13wham.com', '1news.co.nz',
        '209politics.com', '211connectingpoint.org', '24update.net', '29news.com', '411.com',
        '6abc.com', '7news.com.au', '889noticias.mx', '9gag.com', 'aarp.org',
        'abbreviations.com', 'abc10.com', 'abc11.com', 'abc13.com', 'abc30.com',
        'abc3340.com', 'abc7.com', 'abc7amarillo.com', 'abc7chicago.com', 'abc7news.com',
        'abc7ny.com', 'abcnews.com', 'adblock-tester.com', 'adblockninja.com', 'adobe.com',
        'adweek.com', 'aei.org', 'afsc.org', 'airdroid.com', 'ajc.com',
        'al.com', 'alamy.com', 'albumoftheyear.org', 'aliexpress.com', 'aljazeera.com',
        'allaboutcookies.org', 'allbiz.com', 'allthatsinteresting.com', 'alohatube.com', 'altcoinvest.com',
        'amraandelma.com', 'androidcentral.com', 'androidfilehost.com', 'androidguias.com', 'androidheadlines.com',
        'androidtvnews.com', 'answers.com', 'antennasdirect.com', 'anydisplay.app', 'aol.com',
        'apk.gold', 'apkcombo.com', 'apkmirror.com', 'apksum.com', 'apnews.com',
        'apnews.org', 'appbrain.com', 'appdowner.com', 'appfigures.com', 'applemagazine.com',
        'appmus.com', 'appsapk.com', 'appswm.com', 'aptoide.com', 'as.com',
        'atlantablackstar.com', 'audioboom.com', 'aurn.com', 'autostraddle.com', 'avast.com',
        'avg.com', 'avvo.com', 'axios.com', 'azfamily.com', 'balleralert.com',
        'baltimoresun.com', 'barstoolsports.com', 'base64decode.org', 'bbb.org', 'bbc.co.uk',
        'bbc.com', 'bdsmovement.net', 'beinsports.com', 'benzinga.com', 'bicesteradvertiser.net',
        'biglysports.com', 'bigwaveslaundromat.com', 'billboard.com', 'billygraham.org', 'birminghammail.co.uk',
        'bizwest.com', 'blackrock.com', 'bleacherreport.com', 'blockonomi.com', 'blog.driversfilesonline.com',
        'blogspot.com', 'bluemediaworld.com', 'bmj.com', 'boomerbenefits.com', 'borderreport.com',
        'boredpanda.com', 'bossip.com', 'boxden.com', 'brobible.com', 'broadcastingalliance.org',
        'brokerage-review.com', 'brokerchooser.com', 'buildwithparallel.com', 'businessinsider.com', 'businesswire.com',
        'buybackworld.com', 'buzzfeed.com', 'buzzfeednews.com', 'cabletv.com', 'cafebazaar.ir',
        'calbudgetcenter.org', 'calcoasttimes.com', 'california-license-plate.com', 'californiaglobe.com', 'calmatters.org',
        'campusoutreach.org', 'capradio.org', 'carbubly.com', 'carbuzz.com', 'cardog.app',
        'cashify.in', 'castro.fm', 'cbc.ca', 'cbs12.com', 'cbs2iowa.com',
        'cbs8.com', 'cbsaustin.com', 'cbslocal.com', 'cbsnews.com', 'cbssports.com',
        'ccleaner.com', 'ccn-law.com', 'ccn.com', 'celebritynetworth.com', 'celebsorbit.com',
        'celebsrevealed.com', 'cellairis.com', 'cerescourier.com', 'chamberofcommerce.com', 'change.org',
        'charlotteobserver.com', 'chatelaine.com', 'cherryred.co.uk', 'chicagotribune.com', 'chosun.com',
        'christianpost.com', 'chrome-stats.com', 'churchofjesuschristtemples.org', 'citynews.ca', 'citysquares.com',
        'civicgov4.com', 'cjr.org', 'claimdepot.com', 'classmates.com', 'cleanmymac.com',
        'cleveland.com', 'cleveland19.com', 'clickondetroit.com', 'clips4sale.com', 'clrn.org',
        'cloudwards.net', 'cnbc.com', 'cnet.com', 'cnn.com', 'co.com',
        'collider.com', 'comingsoon.net', 'complaintsboard.com', 'complex.com', 'computercity.com',
        'congressweb.com', 'connectify.me', 'consulate-info.com', 'consumeraffairs.com', 'contact-human-resources.com',
        'contactrepresentatives.org', 'cordcuttersnews.com', 'cordcuttingreport.com', 'cosmopolitan.com', 'coub.com',
        'counton2.com', 'coupert.com', 'couponchief.com', 'courttv.com', 'crabroom.com',
        'cricbuzz.com', 'crossrope.com', 'crossingstv.com', 'crypto.com', 'ctvnews.ca',
        'cubaheadlines.com', 'currys.co.uk', 'cyberghostvpn.com', 'cyberhoot.com', 'cybernews.com',
        'cybersecuritynews.com', 'daedalusproduction.com', 'dallasnews.com', 'dallasobserver.com', 'darkskiesfilm.com',
        'datadome.co', 'dawn.com', 'deadline.com', 'deadspin.com', 'debt.org',
        'defensenews.com', 'deirdre.net', 'democracynow.org', 'democraticunderground.com', 'denverpost.com',
        'deseret.com', 'desertsun.com', 'detroitnews.com', 'deviantart.com', 'devicebeast.com',
        'dianetics.org', 'dictionary.com', 'digitalcitizen.life', 'digitalocean.com', 'digitaltrends.com',
        'diply.com', 'discuss.privacyguides.net', 'discussions.apple.com', 'disneyplus.com', 'dispatch.com',
        'distractify.com', 'dlink.com', 'dobridelovi.com', 'donaldjtrump.com', 'donotpay.com',
        'droix.net', 'dtptips.com', 'duocircle.com', 'dw.com', 'earth.org',
        'eastidahonews.com', 'eclipsearchive.org', 'ecoclearsolutions.net', 'economictimes.com', 'edgemedianetwork.com',
        'edu.co', 'edu.vn', 'een.com', 'ehtrust.org', 'eliteshopnutrition.com',
        'elkgrovetribune.com', 'elle.com', 'elle.com.au', 'elpasotimes.com', 'embassies.info',
        'engadget.com', 'envlogs.com', 'eonline.com', 'esgdive.com', 'espn.com',
        'essentiallysports.com', 'ethnicelebs.com', 'etonline.com', 'etsy.com', 'eufy.com',
        'euronews.com', 'ev.com', 'evkx.net', 'evplay.io', 'eveshamjournal.co.uk',
        'everydayhealth.com', 'ew.com', 'eweek.com', 'ewtn.co.uk', 'ewtnnews.com',
        'experte.com', 'express.co.uk', 'expressvpn.com', 'facebook.com', 'factualamerica.com',
        'fairlatterdaysaints.org', 'famousbirthdays.com', 'faphouse.com', 'fastcompany.com', 'fastpeoplesearch.com',
        'fb.com', 'feast-magazine.co.uk', 'financialpost.com', 'findhelp.org', 'findthisbest.com',
        'findyourev.net', 'fintechbrainfood.com', 'finty.com', 'firehouse.com', 'firstamendmentwatch.org',
        'firstcoastnews.com', 'fl.gov', 'flex-digital.net', 'flgov.com', 'folsomtimes.com',
        'foodandwine.com', 'forbes.com', 'forbesmagazine.com', 'forbestravelguide.com', 'fortune.com',
        'forum.quartertothree.com', 'fosslinux.com', 'foursquare.com', 'fox11online.com', 'fox13seattle.com',
        'fox17.com', 'fox23.com', 'fox40.com', 'fox5atlanta.com', 'fox5sandiego.com',
        'fox5vegas.com', 'fox8.com', 'foxbaltimore.com', 'foxbangor.com', 'foxbusiness.com',
        'foxnews.com', 'foxsports.com', 'foxweather.com', 'france24.com', 'freechinapost.com',
        'freedomhouse.org', 'freepressjournal.in', 'ft.com', 'fubo.tv', 'fwweekly.com',
        'gadgethacks.com', 'gamerant.com', 'gamereactor.eu', 'gamespot.com', 'gamingonlinux.com',
        'gazetteer.co', 'gbnews.com', 'gcn.com', 'geeksforgeeks.org', 'gemini.com',
        'geo.tv', 'geocities.ws', 'getadblock.com', 'getapp.com', 'getdroidtips.com',
        'getprospect.com', 'gettyimages.co.uk', 'gettyimages.com', 'giorgioarmanibeauty-usa.com', 'girlsaskguys.com',
        'gizchina.com', 'gizmochina.com', 'gizmodo.com', 'glamour.com', 'globalministries.org',
        'globalnews.ca', 'globenewswire.com', 'globalviewsworld.com', 'globemagazine.com', 'gnara.com',
        'go.com', 'goguardian.com', 'goodhousekeeping.com', 'goodmorningamerica.com', 'gop.com',
        'gop.gov', 'gopjobs.com', 'gq-magazine.co.uk', 'gq.com', 'greenbaypressgazette.com',
        'gridgrab.com', 'grokipedia.com', 'groq.com', 'grunge.com', 'guide-onstar.com',
        'gulfnews.com', 'hardreset.info', 'headlineusa.com', 'healthline.com', 'heavy.com',
        'hellomagazine.com', 'heritage.org', 'hindustantimes.com', 'history.com', 'hitc.com',
        'hollywoodlife.com', 'hollywoodreporter.com', 'homegearwise.com', 'hoodline.com', 'hotdeals.com',
        'hotspotsmagazine.com', 'hours.com', 'hoursfinder.com', 'hoursmap.com', 'houstonchronicle.com',
        'hrw.org', 'huffingtonpost.co.uk', 'huffpost.com', 'hypebeast.com', 'ibtimes.co.uk',
        'icemiller.com', 'idownloadblog.com', 'ienglishstatus.com', 'igeeksblog.com', 'iheart.com',
        'ilounge.com', 'imdb.com', 'imyfone.com', 'imymac.com', 'independent.co.uk',
        'indiamart.com', 'indianexpress.com', 'indiatimes.com', 'infosecurity-magazine.com', 'initioinc.com',
        'inquirer.com', 'insidermonkey.com', 'insidethemagic.net', 'instacart.com', 'insurify.com',
        'intouchweekly.com', 'ipaddress.com', 'iphonelife.com', 'ipqualityscore.com', 'ira-reviews.com',
        'irvinetimes.com', 'issuu.com', 'istockphoto.com', 'itdolozi.com', 'ithinkdiff.com',
        'itup.org', 'iweeklyads.com', 'jackdoherty.com', 'jalopnik.com', 'japantimes.co.jp',
        'jdpower.com', 'joemygod.com', 'joerogan.com', 'journaldemontreal.com', 'journalistexchange.com',
        'journalrecord.com', 'jpost.com', 'juggsmagazines.com', 'justanswer.co.uk', 'justanswer.com',
        'justjared.com', 'justjoeyt.com', 'justwatch.com', 'jw.org', 'kalownacapnews.com',
        'kalshi.com', 'kansascity.com', 'kanyewest.com', 'kaspersky.com', 'katv.com',
        'kcbd.com', 'kcra.com', 'keyt.com', 'kgw.com', 'ki-ele.com',
        'khou.com', 'kidshealth.org', 'kiplinger.com', 'klarna.com', 'kmph.com',
        'kob.com', 'kold.com', 'komonews.com', 'kotaku.com', 'kpic.com',
        'kplctv.com', 'kqed.org', 'kraken.com', 'krcrtv.com', 'kron4.com',
        'krqe.com', 'ksat.com', 'ksdk.com', 'ktla.com', 'ktnv.com',
        'ktsm.com', 'ktvb.com', 'ktvl.com', 'kvia.com', 'kvoa.com',
        'kvue.com', 'kxan.com', 'ladbible.com', 'ladedu.com', 'lamag.com',
        'laptopmag.com', 'lasvegassun.com', 'last.fm', 'latenode.com', 'latimes.com',
        'latintimes.com', 'latterdaysaintcharities.org', 'lbc.co.uk', 'ldsliving.com', 'legalzoom.com',
        'legacy.com', 'lemon8-app.com', 'lensa.com', 'letsfindandfix.com', 'lgbtmap.org',
        'libble.eu', 'lifehacker.com', 'lifenews.com', 'lifewire.com', 'linkedin.com',
        'lipstickalley.com', 'liveaction.org', 'livenowfox.com', 'livescore.com', 'ljworld.com',
        'loc8nearme.com', 'local3news.com', 'localmint.com', 'localnewsmatters.org', 'localwiki.org',
        'lovesac.com', 'lusd.net', 'machow2.com', 'mackeeper.com', 'macobserver.com',
        'macpaw.com', 'macupdate.com', 'macworld.co.uk', 'makeuseof.com', 'maketecheasier.com',
        'malls.com', 'mallsandstores.info', 'mallscenters.com', 'manua.ls', 'manual.com',
        'manualowl.com', 'manuals.com', 'manualshelf.com', 'manualslib.com', 'manualzz.com',
        'mapquest.com', 'marca.com', 'marieclaire.com', 'marketingbrew.com', 'marketwatch.com',
        'mashable.com', 'masslive.com', 'matteralpha.com', 'mcafee.com', 'mccleanusa.com',
        'mcall.com', 'measuredsurvey365.co.uk', 'mediaite.com', 'medicalnewstoday.com', 'mekeltech.com',
        'memedroid.com', 'menonthenet.com', 'menshealth.com', 'mensjournal.com', 'mercurynews.com',
        'metafilter.com', 'metro.co.uk', 'mexicorelocationguide.com', 'mexperience.com', 'miamiherald.com',
        'michelobultra.com', 'mightytravels.com', 'mirror.co.uk', 'mix957gr.com', 'mlb.com',
        'mobikin.com', 'money.com', 'moneytalksnews.com', 'monroneylabels.com', 'montgomeryadvertiser.com',
        'morningstar.com', 'motherjones.com', 'motorbiscuit.com', 'mouthshut.com', 'moviefone.com',
        'ms.now', 'msche.org', 'msn.com', 'msnbc.com', 'mumsnet.com',
        'museai.im', 'music.youtube.com', 'mvp.microsoft.com', 'mychatwrap.com', 'myflorida.com',
        'mygoodnewstv.com', 'mynews13.com', 'myrtlebeachonline.com', 'mypillow.com', 'myshopify.com',
        'mysanantonio.com', 'mystore411.com', 'myweeklyads.net', 'nascar.com', 'nascompares.com',
        'nationalpost.com', 'nationalreview.com', 'nationsonline.org', 'natlawreview.com', 'nba.com',
        'nbcbayarea.com', 'nbcchicago.com', 'nbcconnecticut.com', 'nbclosangeles.com', 'nbcmiami.com',
        'nbcnews.com', 'nbcnewyork.com', 'nbcphiladelphia.com', 'nbcsports.com', 'nbcsportsbayarea.com',
        'nbcwashington.com', 'ncaa.com', 'ncregister.com', 'ndtv.com', 'nebraskaexaminer.com',
        'netaxpayers.org', 'newbega.com', 'newint.org', 'newrepublic.com', 'news.bgov.com',
        'news.com.au', 'news.google.com', 'news18.com', 'news8000.com', 'newsbreak.com',
        'newschannel9.com', 'newsday.com', 'newsflare.com', 'newsnationnow.com', 'newsobserver.com',
        'newsreview.com', 'newsweek.com', 'newswest9.com', 'newswire.com', 'newyorker.com',
        'nickiswift.com', 'nicos-shrimps.com', 'nine.com.au', 'nixos.org', 'nodoleaks.com',
        'nohello.net', 'nolt.io', 'notepad-plus-plus.org', 'norton.com', 'nrlc.org',
        'nymag.com', 'nypost.com', 'nytimes.com', 'oc-media.org', 'ocregister.com',
        'offerup.com', 'officer.com', 'officialusa.com', 'okmagazine.com', 'open-closed.net',
        'opera.com', 'orangeoffer.com', 'oreateai.com', 'orionmagazine.org', 'otterrockradio.com',
        'ouraring.com', 'out.com', 'outsports.com', 'outtraveler.com', 'oxfordmail.co.uk',
        'ozarksfirst.com', 'paheal.net', 'pagesix.com', 'parler.com', 'parler.social',
        'parlerfree.com', 'pastemagazine.com', 'patch.com', 'patriotfetch.com', 'paywalls.org',
        'pcmag.com', 'pcworld.com', 'pedalcommander.com', 'pedestrian.tv', 'pennlive.com',
        'people.com', 'peoplefinders.com', 'perezhilton.com', 'pewresearch.org', 'phonearena.com',
        'photoaid.com', 'phys.org', 'pinterest.com', 'pissedconsumer.com', 'placesguru.com',
        'placewing.com', 'play.google.com', 'plenished.au', 'pocket-lint.com', 'podcasts.apple.com',
        'politicalwire.com', 'ponderworthy.com', 'popcrush.com', 'popsugar.com', 'portforward.com',
        'poweroutage.us', 'prageru.com', 'press-start.com.au', 'pride.com', 'primetimer.com',
        'primevideo.com', 'privacysavvy.com', 'prnewswire.com', 'productreview.com.au', 'project2025.org',
        'protestia.com', 'providencejournal.com', 'provokemedia.com', 'psnews.us', 'pulsegeek.com',
        'purevpn.com', 'q1057.com', 'qq.com', 'queerty.com', 'qz.com',
        'radaris.com', 'radaronline.com', 'radiotimes.com', 'rantsports.com', 'ravishly.com',
        'rawfuckclub.com', 're-thinkingthefuture.com', 'realclearpolicy.com', 'realclearpolling.com', 'reason.com',
        'recharge.com', 'recordnet.com', 'reddithelp.com', 'redditshuffle.com', 'redflagdeals.com',
        'refinery29.com', 'reolink.com', 'responsible-investor.com', 'restoreprivacy.com', 'reuters.com',
        'reviewjournal.com', 'reviews.org', 'rigorousthemes.com', 'ring.com', 'rnz.co.nz',
        'robotreviews.com', 'rockymountainvoice.com', 'rollingstone.com', 'rosevilletoday.com', 'rssing.com',
        'rt.com', 'sacbee.com', 'sacramentocityexpress.com', 'salon.com', 'san.com',
        'sandiegouniontribune.com', 'sbnation.com', 'sbsun.com', 'science.org', 'scmp.com',
        'screenrant.com', 'scribd.com', 'se7ensins.com', 'seattletimes.com', 'security.org',
        'seekingalpha.com', 'semafor.com', 'service-center-locator.com', 'setapp.com', 'sfbayca.com',
        'sfchronicle.com', 'sfgate.com', 'sharkrobovacuum.com', 'shopirobot.com.au', 'shopsavvy.com',
        'showmelocal.com', 'shutterstock.com', 'si.com', 'simplisafe.com', 'simplycodes.com',
        'simplyhired.com', 'siouxlandnews.com', 'siriusxm.com', 'sky.com', 'skysports.com',
        'slate.com', 'smartasset.com', 'smarthomereview.org', 'smashedit.co.nz', 'soapcentral.com',
        'socialcatfish.com', 'socialsecuritybranch.com', 'softonic.com', 'softpedia.com', 'solvecraft.app',
        'sourceforge.net', 'southasiantoday.com.au', 'southcoastmission.com', 'spectator.org', 'spectrumlocalnews.com',
        'speedify.com', 'spiegel.de', 'spin.com', 'sportingnews.com', 'sportskeeda.com',
        'spuc.org.uk', 'sqlauthority.com', 'srpnet.com', 'ssiframing.com', 'ssofficelocation.com',
        'starobserver.com.au', 'statesman.com', 'steagall.net', 'stlfinder.com', 'stocktonia.org',
        'storeopeninghours.com', 'stores-goods.com', 'storesinfo.com', 'storestip.com', 'stuff.tv',
        'substack.com', 'sunlife.ca', 'supertechman.com.au', 'sur.ly', 'surfshark.com',
        'syracuse.com', 't.co', 't.me', 'tapo.com', 'taxfoundation.org',
        'techadvisor.com', 'techbloat.com', 'techcrunch.com', 'techpp.com', 'techradar.com',
        'techrepublic.com', 'techspot.com', 'techworm.net', 'teenvogue.com', 'teamviewer.com',
        'tencent.com', 'tennesseestar.com', 'teslaunch.net', 'teslarati.com', 'texas.gov',
        'texasgop.org', 'texastribune.org', 'the-express.com', 'the-independent.com', 'the-new-norm.fandom.com',
        'the-sun.com', 'the-zurich.com', 'theatlantic.com', 'theblast.com', 'theblaze.com',
        'thechurchnews.com', 'thecityceleb.com', 'theconversation.com', 'thecooldown.com', 'thecostaricanews.com',
        'thecut.com', 'thedeepdive.ca', 'thedesk.net', 'theelectricviking.com', 'thefederalist.com',
        'thefreedictionary.com', 'thegazette.com', 'theglobeandmail.com', 'thegoodguys.com.au', 'thegrio.com',
        'theguardian.com', 'thehill.com', 'thehindu.com', 'thehomepicker.com', 'thejakartapost.com',
        'theknot.com', 'them.us', 'themirror.com', 'themoscowtimes.com', 'thenationaldesk.com',
        'thenationalnews.com', 'thepennyhoarder.com', 'thepiratebay.ee', 'thepostmillennial.com', 'therealnews.com',
        'theredtool.com', 'thereturnguide.com', 'theroot.com', 'theshaderoom.com', 'theshortcut.com',
        'thespun.com', 'thestatesman.com', 'thestar.com', 'thestreet.com', 'thesun.co.uk',
        'thesun.ie', 'thetimes.co.uk', 'theweek.com', 'thewrap.com', 'thinbluelineusa.com',
        'thirdhour.org', 'thoughtco.com', 'thrivenews.co', 'tidal.com', 'tiktok.com',
        'time.com', 'timescolonist.com', 'timesnownews.com', 'tmz.com', 'tmztour.com',
        'tn.gov', 'tntmagazine.com', 'today.com', 'tomsguide.com', 'toofab.com',
        'top10place.com', 'topgear.com', 'topgolf.com', 'topratedfirms.com', 'toptenreviews.com',
        'totalprosports.com', 'tppestcontrolbbsr.com', 'transparencyusa.org', 'trellis.law', 'tripadvisor.com',
        'truecrimetodaypod.com', 'truepeoplesearch.com', 'trump.com', 'truthfinder.com', 'truthinadvertising.org',
        'truthsocial.com', 'trucking.org', 'trustpilot.com', 'tubesafari.com', 'tucson.com',
        'tumbex.com', 'tumblr.com', 'tunebat.com', 'tuneskit.com', 'tv2.dk',
        'tvguide.com', 'tvinsider.com', 'tweaks.com', 'twitter.com', 'tx.us',
        'tycorun.com', 'uline.com', 'umatechnology.org', 'unilad.com', 'universalcargo.com',
        'universalhub.com', 'upi.com', 'uproxx.com', 'uptodown.com', 'usafacts.org',
        'usastudentguide.com', 'usatoday.com', 'usmagazine.com', 'usnews.com', 'vacuumpost.com',
        'valleynewslive.com', 'valuecom.com', 'vancouversun.com', 'vanityfair.com', 'variety.com',
        'vibe.com', 'vice.com', 'visionsource-castlehills.com', 'vistax64.com', 'visualcapitalist.com',
        'vnexpress.net', 'voiceofsandiego.org', 'vogue.com', 'votesmart.org', 'vox.com',
        'vulture.com', 'waaytv.com', 'wane.com', 'washingtoncitypaper.com', 'washingtonpost.com',
        'waybig.com', 'waymarking.com', 'wbaltv.com', 'wchstv.com', 'wcnc.com',
        'wdbj7.com', 'wdkx.com', 'wdsu.com', 'weebly.com', 'wellbx.com',
        'wfla.com', 'wgauradio.com', 'whec.com', 'whereisthebuzz.com', 'whitepages.com',
        'whiterivernow.com', 'whosdatedwho.com', 'wikihow.com', 'wikiwand.com', 'wiktionary.org',
        'windowsdispatch.com', 'windycitytimes.com', 'wired.com', 'wispolitics.com', 'witneygazette.co.uk',
        'wixsite.com', 'wjla.com', 'wjtv.com', 'wlos.com', 'wltx.com',
        'wnep.com', 'wnba.com', 'womenshealthmag.com', 'wondershare.com', 'wootick.com',
        'wpde.com', 'wral.com', 'wsbt.com', 'wsbtv.com', 'wset.com',
        'wsj.com', 'wtnh.com', 'wutshot.com', 'wwd.com', 'wwe.com',
        'wxii12.com', 'x-sou.com', 'x.ai', 'x.com', 'yably.com',
        'yahoo.com', 'yellowpages.com', 'yeslak.com', 'yougov.com', 'yourmechanic.com',
        'yournews.com', 'youtube.fandom.com', 'zdfheute.de', 'zdnet.com', 'zeerawireless.com',
    ]);

    const DOMAIN_SET = CONFIG.dedupeExactDomains
        ? new Set(RAW_DOMAINS.map((d) => d.toLowerCase()))
        : new Set(RAW_DOMAINS);

    const TITLE_REGEXES = TITLE_KEYWORDS.map(
        (term) => new RegExp(`\\b${escapeRegex(term)}\\b`, 'i')
    );

    const MULTI_TLD_REGEXES = MULTI_TLD_BASES.map(
        (base) => new RegExp(`^(?:.+\\.)?${escapeRegex(base)}\\.[a-z]{2,}(?:\\.[a-z]{2,})?$`, 'i')
    );

    const SERP_CONTAINERS = [
        '#rso > div',
        '#search .g',
        '.b_algo',
        '.result',
        '.web-result',
        '.search-result',
        '[data-testid="web-result"]',
        '[data-testid="search-result"]',
    ].join(',');

    const ENGINE_EXCLUSIONS = new Set([
        'google.com', 'bing.com', 'duckduckgo.com', 'search.brave.com',
        'startpage.com', 'ecosia.org', 'kagi.com',
    ]);

    let blockedCount = 0;

    function escapeRegex(value) {
        return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function unwrapSearchUrl(rawHref) {
        if (!rawHref) return null;
        try {
            const url = new URL(rawHref, location.origin);
            const paramKeys = ['url', 'q', 'uddg', 'ru', 'imgurl'];
            for (const key of paramKeys) {
                const candidate = url.searchParams.get(key);
                if (candidate && /^https?:\/\//i.test(candidate)) {
                    return new URL(candidate);
                }
            }
            return url;
        } catch {
            return null;
        }
    }

    function hostMatchesDomainSet(host) {
        let current = host;
        while (current) {
            if (DOMAIN_SET.has(current)) return true;
            const dotIndex = current.indexOf('.');
            if (dotIndex === -1) break;
            current = current.slice(dotIndex + 1);
        }
        return false;
    }

    function hostMatchesBroadTld(host) {
        if (!CONFIG.enableBroadTlds) return false;
        return BROAD_TLDS.some((tld) => host === tld || host.endsWith(`.${tld}`));
    }

    function matchResult(url, titleText) {
        const host = url.hostname.toLowerCase().replace(/^www\./, '');
        const path = url.pathname.toLowerCase();

        if (!host || isEngineSelfHost(host)) return null;

        if (hostMatchesDomainSet(host)) return `domain:${host}`;

        if (CONFIG.enablePathRules) {
            for (const rule of PATH_RULES) {
                const hostOk = host === rule.hostSuffix || host.endsWith(`.${rule.hostSuffix}`);
                if (hostOk && path.startsWith(rule.pathPrefix)) {
                    return `path:${host}${rule.pathPrefix}`;
                }
            }
        }

        for (const rx of MULTI_TLD_REGEXES) {
            if (rx.test(host)) return `multi-tld:${host}`;
        }

        if (hostMatchesBroadTld(host)) return `tld:${host}`;

        if (CONFIG.enableHostKeywords) {
            for (const kw of HOST_KEYWORDS) {
                if (host.includes(kw)) return `host-kw:${kw}`;
            }
        }

        if (CONFIG.enableTitleKeywords && titleText) {
            for (let i = 0; i < TITLE_REGEXES.length; i += 1) {
                if (TITLE_REGEXES[i].test(titleText)) {
                    return `title:${TITLE_KEYWORDS[i]}`;
                }
            }
        }

        return null;
    }

    function isEngineSelfHost(host) {
        for (const engine of ENGINE_EXCLUSIONS) {
            if (host === engine || host.endsWith(`.${engine}`)) return true;
        }
        return false;
    }

    function findResultContainer(anchor) {
        const container = anchor.closest(SERP_CONTAINERS);
        if (container && !container.contains(document.body) && container !== document.documentElement) {
            return container;
        }
        return anchor.parentElement;
    }

    function processAnchors(root = document) {
        const anchors = root.querySelectorAll('a[href^="http"]');
        for (const anchor of anchors) {
            if (anchor.closest(`[${CONFIG.hiddenAttr}]`)) continue;

            const targetUrl = unwrapSearchUrl(anchor.href);
            if (!targetUrl) continue;

            const titleText = (anchor.textContent || '').trim();
            const reason = matchResult(targetUrl, titleText);
            if (!reason) continue;

            const container = findResultContainer(anchor);
            if (!container || container.getAttribute(CONFIG.hiddenAttr) === '1') continue;

            container.setAttribute(CONFIG.hiddenAttr, '1');
            container.setAttribute(CONFIG.reasonAttr, reason);
            container.style.setProperty('display', 'none', 'important');
            blockedCount += 1;
        }
        updateDebugBadge();
    }

    function updateDebugBadge() {
        if (!CONFIG.debugBadge) return;
        let badge = document.getElementById('serp-blocklist-badge');
        if (!badge) {
            badge = document.createElement('div');
            badge.id = 'serp-blocklist-badge';
            Object.assign(badge.style, {
                position: 'fixed',
                bottom: '10px',
                right: '10px',
                zIndex: '2147483647',
                padding: '4px 8px',
                fontSize: '11px',
                fontFamily: 'monospace',
                background: 'rgba(20, 20, 24, 0.88)',
                color: '#e6edf3',
                borderRadius: '6px',
                pointerEvents: 'none',
            });
            document.body?.appendChild(badge);
        }
        badge.textContent = `Blocked SERP items: ${blockedCount}`;
    }

    function init() {
        processAnchors(document);

        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (node.nodeType !== Node.ELEMENT_NODE) continue;
                    if (node.matches?.('a[href^="http"]')) {
                        processAnchors(node.parentElement || document);
                    } else if (node.querySelectorAll) {
                        processAnchors(node);
                    }
                }
            }
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
