/**
 * AI Store Guide Widget - v1.0
 * B2B SaaS Frontend Integration
 */

(function() {
    // 1. الإعدادات الأساسية (تستقبل معرف العميل من الـ Script Tag)
    const currentScript = document.currentScript;
    const clientId = currentScript ? currentScript.getAttribute('data-client-id') : 'test-id';
    
    // ⚠️ ضع هنا رابط الـ Webhook الخاص بـ n8n
    const N8N_WEBHOOK_URL = "https://your-n8n-server.com/webhook/store-guide"; 

    // 2. إنشاء المؤشر الوهمي (Virtual Cursor)
    const cursor = document.createElement('div');
    // تصميم المؤشر كـ SVG ليكون عالي الدقة ولا يحتاج لتحميل صور خارجية
    cursor.innerHTML = `
        <svg width="35" height="35" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5.5 3.21V20.8C5.5 21.45 6.27 21.8 6.77 21.38L11.45 17.47C11.66 17.29 11.93 17.2 12.21 17.2H17.5C18.18 17.2 18.55 16.39 18.09 15.89L5.5 3.21Z" fill="#2563EB" stroke="white" stroke-width="2"/>
        </svg>
    `;
    
    // هندسة الـ CSS للمؤشر (السر هنا في الـ Transition ليتحرك كالبشر)
    Object.assign(cursor.style, {
        position: 'absolute',
        top: '0', left: '0',
        pointerEvents: 'none', // 🚨 مهم جداً: يمنع المؤشر الوهمي من إعاقة نقرات العميل الحقيقية
        zIndex: '999999',
        transition: 'transform 1.2s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.3s ease', // حركة انسيابية فيزيائية
        transform: 'translate(-100px, -100px)', // يبدأ خارج الشاشة
        opacity: '0',
        filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.3))'
    });
    document.body.appendChild(cursor);

    // 3. إنشاء زر المايكروفون العائم
    const micBtn = document.createElement('button');
    micBtn.innerHTML = '🎤 مساعدة ذكية';
    Object.assign(micBtn.style, {
        position: 'fixed',
        bottom: '20px', left: '20px',
        padding: '12px 20px',
        backgroundColor: '#2563EB',
        color: 'white',
        border: 'none', borderRadius: '50px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
        cursor: 'pointer', zIndex: '999998',
        fontFamily: 'inherit', fontWeight: 'bold'
    });
    document.body.appendChild(micBtn);

    // 4. إعداد نظام التعرف على الصوت (Web Speech API)
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        micBtn.style.display = 'none';
        console.error("المتصفح لا يدعم التعرف على الصوت.");
        return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.lang = 'ar-SA'; // مخصص للغة العربية
    recognition.interimResults = false;

    // 5. دالة مسح الصفحة (لإرسال الأزرار المتاحة لـ n8n)
    function getPageElements() {
        // نجمع فقط العناصر المهمة لتقليل حجم البيانات المُرسلة
        const elements = document.querySelectorAll('a, button, [role="button"]');
        let elementsData = [];
        elements.forEach((el, index) => {
            // تجاهل العناصر المخفية
            if (el.offsetParent === null) return; 
            
            // نعطي العنصر ID مؤقت إذا لم يكن لديه واحد لتسهيل العثور عليه لاحقاً
            if (!el.id) el.id = `ai-target-${index}`;
            
            elementsData.push({
                text: el.innerText.trim().substring(0, 30), // النص المكتوب على الزر
                selector: `#${el.id}` // الـ Selector الذي سيرجعه الذكاء الاصطناعي
            });
        });
        return elementsData;
    }

    // 6. منطق التشغيل عند الضغط على المايكروفون
    micBtn.addEventListener('click', () => {
        micBtn.innerHTML = '🎙️ جاري الاستماع...';
        micBtn.style.backgroundColor = '#DC2626';
        recognition.start();
    });

    recognition.onresult = async (event) => {
        const spokenText = event.results[0][0].transcript;
        micBtn.innerHTML = '⏳ جاري التحليل...';
        micBtn.style.backgroundColor = '#D97706';

        try {
            // إرسال البيانات إلى n8n
            const response = await fetch(N8N_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    client_id: clientId,
                    current_url: window.location.href,
                    user_query: spokenText,
                    page_elements: getPageElements()
                })
            });

            const data = await response.json();
            // الرد المتوقع من n8n: { target_selector: "#btn-id", audio_url: "https://..." }

            // 7. تشغيل الصوت وتحريك المؤشر
            if (data.audio_url) {
                const audio = new Audio(data.audio_url);
                audio.play();
            }

            if (data.target_selector) {
                const targetEl = document.querySelector(data.target_selector);
                if (targetEl) {
                    // حساب الإحداثيات الرياضية بدقة (مع الأخذ في الاعتبار التمرير Scroll)
                    const rect = targetEl.getBoundingClientRect();
                    const x = rect.left + (rect.width / 2) + window.scrollX;
                    const y = rect.top + (rect.height / 2) + window.scrollY;

                    // إظهار المؤشر وتحريكه
                    cursor.style.opacity = '1';
                    // نطرح 10 بيكسل ليكون رأس الماوس بالضبط في منتصف الزر
                    cursor.style.transform = `translate(${x - 10}px, ${y - 10}px)`;

                    // عمل تأثير وميض (Highlight) للعنصر المستهدف لجذب انتباه العميل
                    setTimeout(() => {
                        const originalOutline = targetEl.style.outline;
                        const originalTransition = targetEl.style.transition;
                        targetEl.style.transition = 'all 0.3s ease';
                        targetEl.style.outline = '3px solid #2563EB';
                        targetEl.style.outlineOffset = '4px';
                        
                        // إخفاء المؤشر والتأثير بعد 4 ثوانٍ
                        setTimeout(() => {
                            targetEl.style.outline = originalOutline;
                            targetEl.style.transition = originalTransition;
                            cursor.style.opacity = '0';
                        }, 4000);
                    }, 1200); // ننتظر 1.2 ثانية وهي مدة حركة المؤشر
                }
            }
        } catch (error) {
            console.error("Error communicating with AI backend:", error);
        } finally {
            // إعادة الزر لحالته الطبيعية
            micBtn.innerHTML = '🎤 مساعدة ذكية';
            micBtn.style.backgroundColor = '#2563EB';
        }
    };

    recognition.onerror = () => {
        micBtn.innerHTML = '🎤 مساعدة ذكية';
        micBtn.style.backgroundColor = '#2563EB';
    };

})(); // نهاية الـ IIFE
