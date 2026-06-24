function createLightFogParticles() {
    const container = document.getElementById('fogLayer');
    if (!container) return;

    const existing = container.querySelectorAll('.fog-particle');
    existing.forEach(p => p.remove());

    const particleCount = 30;
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'fog-particle';
        const size = 100 + Math.random() * 150;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        particle.style.opacity = 0.5 + Math.random() * 0.3;
        const direction = Math.random() < 0.5 ? 'driftLeft' : 'driftRight';
        particle.style.animation = `${direction} 1.6s ease-out forwards`;
        particle.style.animationDelay = `${Math.random() * 0.5}s`;
        container.appendChild(particle);
    }
}

const bookWrapper = document.getElementById('bookWrapper');
let isAnimating = false;
let animationEndHandler = null;

function jumpToSecondPage() {
    window.location.href = 'zw-index.html';
}

function openBookAndRedirect() {
    if (isAnimating) return;
    isAnimating = true;
    bookWrapper.classList.add('book-opening');

    const onAnimationFinish = () => {
        if (animationEndHandler) {
            bookWrapper.removeEventListener('animationend', animationEndHandler);
            bookWrapper.removeEventListener('webkitAnimationEnd', animationEndHandler);
            animationEndHandler = null;
        }
        jumpToSecondPage();
    };

    animationEndHandler = onAnimationFinish;
    bookWrapper.addEventListener('animationend', animationEndHandler);
    bookWrapper.addEventListener('webkitAnimationEnd', animationEndHandler);
}

bookWrapper.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!isAnimating) openBookAndRedirect();
});

bookWrapper.addEventListener('mouseenter', () => {
    if (!isAnimating) bookWrapper.style.transform = 'translateY(-6px)';
});

bookWrapper.addEventListener('mouseleave', () => {
    if (!isAnimating) bookWrapper.style.transform = 'translateY(0px)';
});

createLightFogParticles();

let resizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        createLightFogParticles();
    }, 200);
});
