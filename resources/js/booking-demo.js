import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

const PACKAGES = [
    {
        id: 'siring',
        title: 'Paket Kelotok dari Siring',
        destination: 'Pasar Terapung Lok Baintan',
        meeting: 'Dermaga Siring, Banjarmasin',
        time: '05.30 WITA',
        price: 450000,
        capacity: 15,
    },
    {
        id: 'dermaga-lokal',
        title: 'Paket Kelotok dari Dermaga Lokal',
        destination: 'Pasar Terapung Lok Baintan',
        meeting: 'Dermaga Lok Baintan',
        time: '06.00 WITA',
        price: 250000,
        capacity: 8,
    },
    {
        id: 'martapura',
        title: 'Paket Susur Sungai Martapura',
        destination: 'Sungai Martapura',
        meeting: 'Dermaga Siring, Banjarmasin',
        time: '07.00 WITA',
        price: 50000,
        capacity: null,
    },
];

const SIMULATION_METHODS = ['bsi', 'btn', 'cimb', 'danamon', 'dana', 'ovo', 'linkaja'];
const ACTIVE_METHODS = ['qris', 'bca', 'bni', 'bri', 'permata', 'mandiri', 'gopay', 'shopeepay'];
const PAYMENT_METHODS = [
    { id: 'qris', label: 'QRIS', confirm: 'Selesaikan Pembayaran', type: 'qr' },
    { id: 'cash', label: 'Tunai', confirm: 'Selesaikan Pembayaran', type: 'cash' },
    { id: 'transfer', label: 'Transfer Bank', confirm: 'Pilih Bank', type: 'category' },
    { id: 'bca', label: 'BCA', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'bri', label: 'BRI', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'bni', label: 'BNI', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'mandiri', label: 'Mandiri', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'permata', label: 'Permata', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'bsi', label: 'BSI', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'btn', label: 'BTN', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'cimb', label: 'CIMB Niaga', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'danamon', label: 'Danamon', confirm: 'Selesaikan Pembayaran', type: 'bank' },
    { id: 'dana', label: 'DANA', confirm: 'Selesaikan Pembayaran', type: 'wallet' },
    { id: 'gopay', label: 'GoPay', confirm: 'Selesaikan Pembayaran', type: 'wallet' },
    { id: 'ovo', label: 'OVO', confirm: 'Selesaikan Pembayaran', type: 'wallet' },
    { id: 'shopeepay', label: 'ShopeePay', confirm: 'Selesaikan Pembayaran', type: 'wallet' },
    { id: 'linkaja', label: 'LinkAja', confirm: 'Selesaikan Pembayaran', type: 'wallet' },
];

const rupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

const money = (amount) => rupiah.format(amount);
const unit = (item) => item.capacity ? 'per perahu' : 'per orang';
const findPackage = (id) => PACKAGES.find((item) => item.id === id);

// Payment credentials are intentionally absent until the gateway is connected.
const paymentIcon = (type) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({ qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h4v4h-7z"/>', cash: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="12" cy="12" r="3"/>', bank: '<path d="M3 9l9-6 9 6H3zm2 3v6m5-6v6m4-6v6m5-6v6M3 21h18"/>', wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 10h-6v5h6"/>' })[type] || ''}</svg>`;
function methodMark(method) {
    return `<span class="lb-provider-mark" data-provider="${method.id}">${(ACTIVE_METHODS.includes(method.id) || SIMULATION_METHODS.includes(method.id)) ? `<img class="lb-provider-logo" src="/payment-logos/${method.id}.png" alt="" hidden><span class="lb-provider-fallback">${paymentIcon(method.type)}</span>` : paymentIcon(method.type === 'category' ? 'bank' : method.type)}<span class="lb-provider-label">${method.label}</span></span>`;
}
function instruction(title, steps) {
    return `<details class="lb-instruction"><summary>${title}<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><ol>${steps.map(step => `<li>${step}</li>`).join('')}</ol></details>`;
}

function paymentGuide(id) {
    const guides = {
        bca: [['BCA mobile', ['Buka m-BCA, pilih m-Transfer lalu BCA Virtual Account.', 'Masukkan nomor VA yang ditampilkan.', 'Periksa nama penerima dan nominal, lalu konfirmasi.']], ['ATM BCA', ['Pilih Transaksi Lainnya, Transfer, lalu BCA Virtual Account.', 'Masukkan nomor VA, periksa rincian dan konfirmasi.']]],
        bri: [['BRImo', ['Buka menu BRIVA.', 'Masukkan nomor BRIVA yang tersedia.', 'Periksa tagihan dan konfirmasi.']], ['ATM BRI', ['Pilih Transaksi Lainnya, Pembayaran, lalu BRIVA.', 'Masukkan nomor BRIVA dan periksa tagihan sebelum konfirmasi.']]],
        bni: [['Mobile banking BNI', ['Pilih menu Transfer atau Virtual Account Billing sesuai aplikasi.', 'Masukkan nomor VA BNI.', 'Periksa rincian dan konfirmasi.']], ['ATM BNI', ['Pilih Menu Lain, Transfer, lalu Virtual Account Billing.', 'Masukkan nomor VA dan konfirmasi setelah memeriksa tagihan.']]],
        permata: [['PermataMobile', ['Pilih menu pembayaran atau transfer Virtual Account.', 'Masukkan nomor VA Permata.', 'Periksa nominal dan konfirmasi.']], ['ATM', ['Pilih menu pembayaran atau transfer yang mendukung VA Permata.', 'Masukkan nomor VA, periksa rincian dan konfirmasi.']]],
        mandiri: [['Livin’ by Mandiri', ['Pilih Bayar dan cari penyedia tagihan sesuai kode perusahaan.', 'Masukkan nomor tagihan.', 'Periksa nominal dan konfirmasi.']], ['ATM Mandiri', ['Pilih Bayar/Beli, kemudian Multipayment.', 'Masukkan kode perusahaan dan nomor tagihan.', 'Periksa rincian dan konfirmasi.']]],
        gopay: [['GoPay', ['Buka tautan pembayaran atau kode QR yang tersedia.', 'Periksa nama penerima dan nominal.', 'Konfirmasi melalui aplikasi GoPay yang sesuai.']]],
        shopeepay: [['ShopeePay', ['Buka tautan pembayaran atau kode QR yang tersedia.', 'Periksa rincian pembayaran.', 'Konfirmasi melalui aplikasi ShopeePay.']]],
        qris: [['QRIS', ['Buka aplikasi pendukung QRIS.', 'Pindai kode QR transaksi.', 'Periksa nominal dan konfirmasi.']]]
    };
    const demo = instruction('Cara pembayaran Sandbox', ['Buka <a href="https://docs.midtrans.com/docs/testing-payment-on-sandbox" target="_blank" rel="noopener noreferrer">panduan pengujian resmi Midtrans</a> dan pilih alat sesuai metode pembayaran.', id === 'qris' ? 'Masukkan tautan QRIS transaksi.' : id === 'mandiri' ? 'Masukkan kode perusahaan dan nomor tagihan pada alat Mandiri.' : ['gopay', 'shopeepay'].includes(id) ? 'Gunakan tautan pengujian atau kode QR yang diberikan Midtrans.' : 'Masukkan nomor Virtual Account pada alat pengujian bank.', 'Selesaikan pengujian, kembali ke website dan periksa status. Jangan gunakan dana sungguhan.']);
    return demo + '<p class="lb-ticket-caption">Panduan berikut untuk transaksi Production. Nama menu dapat berbeda menurut versi aplikasi.</p>' + (guides[id] || []).map(([title, steps]) => instruction(title, steps)).join('');
}

const ICONS = {
    owner: '<circle cx="12" cy="7" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2z"/>',
    schedule: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>',
    destination: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
    meeting: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    code: '<path d="m3 11 8-8h8l2 2v8l-8 8-3-3a2 2 0 0 0-3-3z"/>',
    method: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/>',
    total: '<circle cx="12" cy="12" r="9"/><path d="M9 9h6m-6 6h6"/>',
};

function ticketRow(field, label) {
    return `<p>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true">${ICONS[field]}</svg>
        <span><strong>${label}:</strong> <span data-ticket="${field}"></span></span>
    </p>`;
}

function calculatePrice(item, visitors) {
    const quantity = item.capacity
        ? Math.ceil(visitors / item.capacity)
        : visitors;

    return {
        quantityLabel: `${quantity} ${item.capacity ? 'perahu' : 'orang'}`,
        total: quantity * item.price,
    };
}

function makeTicketCode() {
    const random = crypto.getRandomValues(new Uint32Array(2));
    const suffix = Array.from(random, (value) =>
        value.toString(16).padStart(8, '0'),
    ).join('').toUpperCase();

    return `LB-TEST-${suffix}`;
}

function installStyles() {
    if (document.getElementById('lb-booking-styles')) return;

    const style = document.createElement('style');
    style.id = 'lb-booking-styles';
    style.textContent = `
        #travel-planner .lb-planner-submit-feedback {
            display: block;
            padding: 13px 16px;
            margin: 12px 0 0;
            border: 1px solid #c77f70;
            border-radius: 10px;
            background: #fff2ed;
            color: #843b2c;
            font-size: 14px;
            font-weight: 600;
            line-height: 1.55;
        }
        #travel-planner .lb-planner-submit-feedback[hidden] { display: none !important; }
        #travel-planner .planner-actions button[type="submit"] {
            cursor: pointer;
            pointer-events: auto;
        }
        #travel-planner [data-booking-screen][hidden],
        #travel-planner [data-booking-quote][hidden],
        #travel-planner [data-booking-summary][hidden],
        #travel-planner [data-payment-details][hidden],
        #travel-planner [data-download-status][hidden] {
            display: none !important;
        }

        #travel-planner .lb-booking-steps {
            flex-wrap: wrap;
            gap: 8px 20px;
        }

        .lb-package-catalog {
            max-width: 1120px;
            margin: 26px auto;
            padding: 0 16px;
            color: #173e34;
        }

        .lb-package-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
            gap: 12px;
            margin-top: 12px;
        }

        .lb-package-card,
        #travel-planner .lb-booking-panel {
            padding: 16px;
            border: 1px solid #aec0a8;
            border-radius: 12px;
            background: #faf7ef;
            color: #173e34;
        }

        .lb-package-card > :first-child,
        #travel-planner .lb-booking-panel > :first-child {
            margin-top: 0;
        }

        .lb-package-card p,
        #travel-planner .lb-booking-panel p {
            margin: 6px 0;
            overflow-wrap: anywhere;
        }

        #travel-planner .lb-booking-panel {
            margin: 18px 0;
        }

        #travel-planner .lb-booking-panel select {
            display: block;
            width: 100%;
            margin: 7px 0;
            padding: 10px;
            border: 1px solid #aec0a8;
            border-radius: 8px;
            background: #fff;
            color: #173e34;
            font: inherit;
        }

        #travel-planner .lb-booking-total {
            padding-top: 8px;
            border-top: 1px solid #d3bb89;
        }

        #travel-planner .lb-payment-methods {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
            margin: 12px 0;
        }
        #travel-planner .lb-payment-methods [data-payment-more] {
            grid-column: 1 / -1;
        }
        @media (max-width: 640px) {
            #travel-planner .lb-payment-methods {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }
        @media (max-width: 370px) {
            #travel-planner .lb-payment-methods {
                grid-template-columns: minmax(0, 1fr);
            }
        }

        #travel-planner .lb-payment-methods .button {
            min-width: 0;
            white-space: normal;
            text-align: center;
        }

        #travel-planner .lb-payment-details {
            margin-top: 14px;
            padding: 13px;
            border: 1px solid #d7dfcd;
            border-radius: 9px;
            background: #f1f4ea;
        }

        #travel-planner .lb-payment-details h4 {
            margin-top: 0;
        }

        #travel-planner .lb-payment-qr {
            display: block;
            max-width: 100%;
            margin: 10px auto;
        }

        #travel-planner [data-payment-confirm]:disabled,
        #travel-planner .lb-ticket-download:disabled {
            opacity: 0.55;
            cursor: not-allowed;
        }

        #travel-planner .lb-ticket {
            display: grid;
            gap: 12px;
            color: #173e34;
        }

        #travel-planner .lb-ticket-image {
            --ticket-background: #f8f6ee;
            display: grid;
            gap: 12px;
            padding: 10px;
            background: var(--ticket-background);
        }

        #travel-planner .lb-ticket-confirmed {
            margin: 0;
            padding: 12px 16px;
            border-radius: 10px;
            background: #dbe7cd;
            color: #173e34;
            font-weight: 700;
        }

        #travel-planner .lb-ticket-card {
            position: relative;
            min-width: 0;
            padding: 18px 24px;
            border: 1px solid #aec0a8;
            border-radius: 12px;
            background: #faf7ef;
            overflow-wrap: anywhere;
        }

        #travel-planner .lb-ticket-card::before,
        #travel-planner .lb-ticket-card::after {
            position: absolute;
            top: 50%;
            width: 22px;
            height: 22px;
            border: 1px solid #aec0a8;
            border-radius: 50%;
            background: var(--ticket-background);
            content: '';
        }

        #travel-planner .lb-ticket-card::before {
            left: -1px;
            transform: translate(-50%, -50%);
            clip-path: inset(0 0 0 50%);
        }

        #travel-planner .lb-ticket-card::after {
            right: -1px;
            transform: translate(50%, -50%);
            clip-path: inset(0 50% 0 0);
        }

        #travel-planner .lb-ticket-title {
            padding-left: 14px;
            border-left: 3px solid #b69456;
        }

        #travel-planner .lb-ticket-title h3 {
            margin: 0;
            color: #173e34;
            font: 700 clamp(21px, 4vw, 28px)/1.2 Georgia, serif;
        }

        #travel-planner .lb-ticket-title p {
            margin: 4px 0 0;
            color: #556955;
        }

        #travel-planner .lb-ticket-rows {
            margin-top: 13px;
            padding-top: 13px;
            border-top: 1px solid #d3bb89;
        }

        #travel-planner .lb-ticket-rows p {
            display: flex;
            align-items: flex-start;
            gap: 9px;
            margin: 0 0 8px;
            color: #556955;
            font-size: 13px;
        }

        #travel-planner .lb-ticket-rows strong {
            color: #173e34;
        }

        #travel-planner .lb-ticket-rows svg {
            flex: 0 0 18px;
            width: 18px;
            height: 18px;
        }

        #travel-planner .lb-ticket-caption {
            margin: 0;
            color: #556955;
            font-size: 12px;
        }

        #travel-planner .lb-ticket-download {
            width: 100%;
            min-height: 45px;
            padding: 10px 16px;
            border: 1px solid #aec0a8;
            border-radius: 10px;
            background: #e2e8d7;
            color: #173e34;
            font-weight: 700;
            cursor: pointer;
        }

        #travel-planner .lb-ticket-download:hover {
            background: #d5e2cb;
        }

        @media (max-width: 480px) {
            #travel-planner .lb-ticket-card {
                padding: 16px 18px;
            }
        }
    `;

    document.head.append(style);
}

function showPackageCatalog() {
    const activity = document.querySelector('[data-activity-tabs]');
    if (!activity || document.querySelector('[data-lb-package-catalog]')) return;

    const catalog = document.createElement('section');
    catalog.className = 'lb-package-catalog';
    catalog.dataset.lbPackageCatalog = '';
    catalog.innerHTML = `
        <div class="lb-catalog-heading">
            <div>
                <span class="lb-catalog-eyebrow">RENCANAKAN KUNJUNGAN</span>
                <h2>Pilihan Paket dan Harga</h2>
                <p>Pilih pengalaman yang sesuai dengan titik keberangkatan dan jumlah rombonganmu.</p>
            </div>
            <span class="lb-catalog-count">${String(PACKAGES.length).padStart(2, '0')} pilihan perjalanan</span>
        </div>
        <div class="lb-package-grid"></div>
        <p class="lb-catalog-disclaimer">Harga merupakan ilustrasi untuk proyek pembelajaran dan bukan penawaran resmi.</p>
    `;

    const grid = catalog.querySelector('.lb-package-grid');
    for (const [index, item] of PACKAGES.entries()) {
        const card = document.createElement('article');
        card.className = 'lb-package-card';
        card.innerHTML = `
            <div class="lb-package-card-top">
                <span class="lb-package-number">PAKET ${String(index + 1).padStart(2, '0')}</span>
                <span class="lb-package-category">${item.capacity ? 'Sewa perahu' : 'Per orang'}</span>
            </div>
            <h3></h3>
            <dl class="lb-package-info">
                <div><dt>Tujuan</dt><dd data-package="destination"></dd></div>
                <div><dt>Titik kumpul</dt><dd data-package="meeting"></dd></div>
                <div><dt>Keberangkatan</dt><dd data-package="time"></dd></div>
            </dl>
            <div class="lb-package-footer">
                <div class="lb-package-price"><small>Harga paket</small><strong data-package="price"></strong><span data-package="unit"></span></div>
                <button type="button" class="lb-package-choose">Pilih Paket</button>
            </div>
        `;
        card.querySelector('h3').textContent = item.title;
        card.querySelector('[data-package="destination"]').textContent = item.destination;
        card.querySelector('[data-package="meeting"]').textContent = item.meeting;
        card.querySelector('[data-package="time"]').textContent = item.time;
        card.querySelector('[data-package="price"]').textContent = money(item.price);
        card.querySelector('[data-package="unit"]').textContent = unit(item);
        card.querySelector('.lb-package-choose').addEventListener('click', () => {
            const planner = document.getElementById('travel-planner');
            if (!planner) return;
            const select = planner.querySelector('#lb-booking-package');
            if (select) {
                select.value = item.id;
                select.dispatchEvent(new Event('change', { bubbles: true }));
            }
            planner.dispatchEvent(new CustomEvent('lb:catalog-select', { detail: { id: item.id } }));
            const opener = document.querySelector('[data-open-planner]');
            if (opener) opener.click();
            else if (!planner.open && typeof planner.showModal === 'function') planner.showModal();
        });
        grid.append(card);
    }

    (activity.closest('section') || activity).after(catalog);
}

function writeFields(root, attribute, values) {
    for (const [key, value] of Object.entries(values)) {
        const element = root.querySelector(`[${attribute}="${key}"]`);
        if (element) element.textContent = value;
    }
}

async function ticketImage(card) {
    await document.fonts?.ready;
    const { width, height } = card.getBoundingClientRect();
    if (!width || !height) throw new Error('Kartu tiket belum terlihat.');
    const image = await toPng(card, {
        backgroundColor: '#f8f6ee',
        pixelRatio: 3,
        skipFonts: true,
        cacheBust: true,
    });
    return { image, width, height };
}

async function saveTicketPng(card, code) {
    const { image } = await ticketImage(card);
    const link = document.createElement('a');
    link.href = image;
    link.download = `Tiket-Lok-Baintan-${code}.png`;
    document.body.append(link);
    link.click();
    link.remove();
}

async function saveTicketPdf(card, code) {
    const { image, width, height } = await ticketImage(card);

    const pdf = new jsPDF({
        orientation: width >= height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 15;

    const scale = Math.min(
        (pageWidth - margin * 2) / width,
        (pageHeight - margin * 2) / height,
    );

    const imageWidth = width * scale;
    const imageHeight = height * scale;

    pdf.addImage(
        image,
        'PNG',
        (pageWidth - imageWidth) / 2,
        (pageHeight - imageHeight) / 2,
        imageWidth,
        imageHeight,
    );

    pdf.save(`Tiket-Lok-Baintan-${code}.pdf`);
}

export function setupBookingDemo(planner) {
    installStyles();
    showPackageCatalog();

    if (!planner || planner.dataset.bookingDemoBound) return;

    const form = planner.querySelector('#planner-form');
    const result = planner.querySelector('#plan-result');
    const steps = planner.querySelector('.planner-steps');
    const actions = result?.querySelector('.result-actions');
    const grid = form?.querySelector('.form-grid');
    const surface = planner.querySelector('.modal-surface');

    if (!form || !result || !steps || !actions || !grid || !surface) return;
    planner.dataset.bookingDemoBound = 'true';

    const heading = planner.querySelector('.planner-heading > p');
    if (heading) {
        heading.textContent =
            'Pilih paket dan periksa rincian biaya sebelum membuat rencana perjalanan.';
    }

    steps.classList.add('lb-booking-steps');
    steps.insertAdjacentHTML('beforeend', `
        <span data-step-label="payment">03 · Pembayaran</span>
        <span data-step-label="ticket">04 · Tiket digital</span>
    `);

    grid.insertAdjacentHTML('afterbegin', `
        <label class="departure-field">
            Nama pemesan
            <input name="bookingName" type="text" required maxlength="80"
                autocomplete="name" placeholder="Masukkan nama lengkap"
                aria-describedby="lb-name-error">
            <span class="field-error" id="lb-name-error" role="alert"></span>
        </label>
    `);

    grid.insertAdjacentHTML('afterend', `
        <section class="lb-booking-panel lb-package-field" aria-labelledby="lb-package-title">
            <label class="departure-field" for="lb-booking-package" id="lb-package-title">Paket dan Harga
                <select id="lb-booking-package" name="bookingPackage" required
                    aria-describedby="lb-package-hint lb-package-error">
                    <option value="">Pilih paket perjalanan</option>
                </select>
            </label>
            <small id="lb-package-hint">Pilih paket berdasarkan tujuan dan titik kumpul.</small>
            <p class="field-error" id="lb-package-error" role="alert"></p>

            <div class="lb-quote" data-booking-quote hidden aria-live="polite">
                <dl class="lb-quote-facts">
                    <div><dt>Tujuan</dt><dd data-quote="destination"></dd></div>
                    <div><dt>Titik kumpul</dt><dd data-quote="meeting"></dd></div>
                    <div><dt>Waktu keberangkatan</dt><dd data-quote="time"></dd></div>
                    <div><dt>Tarif paket</dt><dd data-quote="price"></dd></div>
                </dl>
                <div class="lb-quote-bottom">
                    <span data-quote="calculation"></span>
                    <strong>Total <span data-quote="total"></span></strong>
                </div>
            </div>
        </section>
    `);

    actions.insertAdjacentHTML('beforebegin', `
        <section class="lb-booking-panel lb-summary-panel" data-booking-summary hidden>
            <div class="lb-summary-heading">
                <div><span>PAKET TERPILIH</span><h4 data-summary="title"></h4></div>
                <span class="lb-summary-mark" aria-hidden="true">01</span>
            </div>
            <dl class="lb-summary-facts">
                <div><dt>Tujuan</dt><dd data-summary="destination"></dd></div>
                <div><dt>Titik kumpul</dt><dd data-summary="meeting"></dd></div>
                <div><dt>Waktu keberangkatan</dt><dd data-summary="schedule"></dd></div>
                <div><dt>Perhitungan</dt><dd data-summary="calculation"></dd></div>
            </dl>
            <div class="lb-summary-total"><span>Total pembayaran</span><strong data-summary="total"></strong></div>
        </section>
        <p class="field-error" data-booking-error role="alert"></p>
        <div class="lb-saved-edit lb-saved-edit-bottom" data-saved-edit hidden>
            <span>Ingin memperbarui rencana yang tersimpan?</span>
            <button type="button" class="button planner-outline" data-edit-saved-plan>Ubah Rencana</button>
        </div>
        <div class="lb-prepayment-action">
            <button type="button" class="button primary" data-booking-start>Lanjut ke Pembayaran</button>
            <p>Pembayaran belum aktif. Rencana kunjungan tidak menjamin reservasi.</p>
        </div>
    `);

    // Other itinerary actions will be available only after the digital ticket is issued.
    actions.hidden = true;

    result.insertAdjacentHTML('afterend', `
        <section class="plan-result lb-booking-screen" data-booking-screen="payment" hidden>
            <div class="plan-result-top">
                <span>TAHAP 03 · PEMBAYARAN</span>
                <h3 tabindex="-1">Pilih cara pembayaran</h3>
                <p data-payment-summary></p>
            </div>
            <div class="lb-payment-amount">
                <span>Total pembayaran</span>
                <strong data-payment-total></strong>
                <small>Mode pengujian — tidak menggunakan uang sungguhan.</small>
            </div>
            <section class="lb-booking-panel lb-payment-panel" aria-labelledby="lb-payment-method-title">
                <div class="lb-payment-heading">
                    <h4 id="lb-payment-method-title">Metode pembayaran</h4>
                    <p>Pilih metode pembayaran yang diinginkan.</p>
                </div>
                <div class="lb-payment-methods" role="group" aria-label="Metode pembayaran">
                    ${PAYMENT_METHODS.filter(method => ['qris', 'cash'].includes(method.id)).map((method) => `
                        <button type="button" class="button planner-outline"
                            data-payment-method="${method.id}" aria-label="${method.label}" aria-pressed="false">
                            ${methodMark(method)}
                        </button>
                    `).join('')}
                    <button type="button" class="button planner-outline" data-payment-more
                        aria-expanded="false" aria-controls="lb-payment-extra">Bank &amp; E-Wallet</button>
                </div>
                <div class="lb-payment-extra" id="lb-payment-extra" data-payment-extra hidden>
                    <p>Pilih bank atau dompet digital sesuai kebutuhan.</p>
                    <div class="lb-payment-extra-grid">
                        <div class="lb-method-category"><h5>Transfer Bank</h5><div class="lb-method-choice-grid">
                            ${PAYMENT_METHODS.filter((method) => method.type === 'bank').map((method) => `
                                <button type="button" class="button planner-outline"
                                    data-payment-method="${method.id}" aria-label="${method.label}" aria-pressed="false">${methodMark(method)}</button>
                            `).join('')}
                        </div></div>
                        <div class="lb-method-category"><h5>E-Wallet</h5><div class="lb-method-choice-grid">
                            ${PAYMENT_METHODS.filter((method) => method.type === 'wallet').map((method) => `
                                <button type="button" class="button planner-outline"
                                    data-payment-method="${method.id}" aria-label="${method.label}" aria-pressed="false">${methodMark(method)}</button>
                            `).join('')}
                        </div></div>
                    </div>
                    
                </div>
                <div class="lb-payment-details" data-payment-details hidden>
                    <h4 data-payment-method-name></h4>
                    <p data-payment-method-amount></p>
                    <div data-payment-instructions></div>
                </div>
                <p class="lb-ticket-caption" data-payment-feedback role="status"></p>
            </section>
            <div class="lb-payment-actions">
                <button type="button" class="button planner-outline" data-booking-back>Kembali ke Ringkasan</button>
                <button type="button" class="button primary" data-payment-confirm disabled>
                    Buat Pembayaran
                </button>
            </div>
        </section>

        <section class="plan-result" data-booking-screen="ticket" hidden>
            <div class="lb-ticket">
                <div class="lb-ticket-image" data-ticket-image>
                    <p class="lb-ticket-confirmed">Menunggu konfirmasi pembayaran</p>

                    <div class="lb-ticket-card">
                        <div class="lb-ticket-title">
                            <h3 tabindex="-1" data-ticket="title"></h3>
                            <p data-ticket="group"></p>
                        </div>

                        <div class="lb-ticket-rows">
                            ${ticketRow('owner', 'Nama pemesan')}
                            ${ticketRow('schedule', 'Jadwal kunjungan')}
                            ${ticketRow('destination', 'Tujuan')}
                            ${ticketRow('meeting', 'Titik kumpul')}
                            ${ticketRow('code', 'Kode tiket')}
                            ${ticketRow('method', 'Metode pembayaran')}
                            ${ticketRow('total', 'Total pembayaran')}
                        </div>
                    </div>

                    <p class="lb-ticket-caption">Tiket pengujian — Tidak berlaku untuk kunjungan</p>
                </div>

                <div class="lb-ticket-downloads">
                    <button type="button" class="lb-ticket-download" data-booking-download="pdf">Unduh Tiket PDF</button>
                    <button type="button" class="lb-ticket-download" data-booking-download="png">Unduh Tiket Gambar (PNG)</button>
                </div>
                <p class="lb-ticket-caption" data-download-status role="status" hidden></p>
                <section class="lb-post-ticket" data-post-ticket-actions>
                    <div class="lb-post-ticket-heading">
                        <h4>Kelola rencana perjalananmu</h4>
                        <p>Tiket pengujian sudah tersedia. Kamu bisa melihat, menyimpan, atau membagikan rencananya.</p>
                    </div>
                </section>
            </div>
        </section>
    `);

    const nameInput = form.elements.bookingName;
    const visitorsInput = form.elements.visitors;
    const packageSelect = form.elements.bookingPackage;
    const nameError = form.querySelector('#lb-name-error');
    const packageError = form.querySelector('#lb-package-error');
    const quote = form.querySelector('[data-booking-quote]');

    const summary = result.querySelector('[data-booking-summary]');
    const bookingError = result.querySelector('[data-booking-error]');
    const startButton = result.querySelector('[data-booking-start]');
    const editButton = result.querySelector('[data-edit-plan]');
    const savedButton = planner.querySelector('[data-open-saved-from-form]');

    result.querySelector('.plan-result-top')?.insertAdjacentHTML('afterend', `
        <div class="lb-saved-edit" data-saved-edit hidden>
            <span>Rencana tersimpan dapat disesuaikan kembali.</span>
            <button type="button" class="button planner-outline" data-edit-saved-plan>Ubah Rencana</button>
        </div>
    `);
    const savedEdits = [...result.querySelectorAll('[data-saved-edit]')];

    const payment = planner.querySelector('[data-booking-screen="payment"]');
    const showLogo = img => { if (img.matches?.('.lb-provider-logo') && img.naturalWidth > 0) { img.hidden = false; img.nextElementSibling.hidden = true; img.closest('.lb-provider-mark').classList.add('has-logo'); } };
    payment.addEventListener('load', e => showLogo(e.target), true);
    payment.querySelectorAll('.lb-provider-logo').forEach(showLogo);
    const paymentDetails = payment.querySelector('[data-payment-details]');
    const paymentInstructions = payment.querySelector('[data-payment-instructions]');
    const paymentFeedback = payment.querySelector('[data-payment-feedback]');
    const confirmButton = payment.querySelector('[data-payment-confirm]');
    const methodButtons = [...payment.querySelectorAll('[data-payment-method]')];
    const moreButton = payment.querySelector('[data-payment-more]');
    const extraMethods = payment.querySelector('[data-payment-extra]');

    const ticket = planner.querySelector('[data-booking-screen="ticket"]');
    const downloadButtons = [...ticket.querySelectorAll('[data-booking-download]')];
    const downloadStatus = ticket.querySelector('[data-download-status]');

    let order = null;
    const postTicket = ticket.querySelector('[data-post-ticket-actions]');
    // Move existing controls rather than duplicating handlers registered in app.js.
    postTicket.append(actions);
    actions.hidden = true;
    actions.classList.add('lb-post-ticket-actions');
    result.insertAdjacentHTML('beforeend', `
        <div class="lb-return-ticket" data-return-ticket hidden>
            <button type="button" class="button planner-outline">Kembali ke Tiket Digital</button>
        </div>
    `);
    const returnTicket = result.querySelector('[data-return-ticket]');
    returnTicket.querySelector('button').addEventListener('click', () => showStep('ticket'));

    for (const item of PACKAGES) {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = `${item.title} · ${money(item.price)} ${unit(item)}`;
        packageSelect.append(option);
    }

    function getPlan() {
        return JSON.parse(planner.dataset.currentPlan || 'null');
    }

    function restoreInputs(plan) {
        if (!plan) return;
        nameInput.value = plan.bookingName || '';
        packageSelect.value = findPackage(plan.bookingPackageId) ? plan.bookingPackageId : '';
        form.elements.date.value = plan.date || '';
        form.elements.visitors.value = plan.visitors || 1;
        const departureOption = [...form.elements.departure.options].find((option) =>
            option.dataset.query === plan.departureQuery ||
            option.textContent.trim() === (plan.departure || '').trim(),
        );
        if (departureOption) form.elements.departure.value = departureOption.value;
        form.querySelectorAll('[name="activities[]"]').forEach((checkbox) => {
            checkbox.checked = (plan.activities || []).includes(checkbox.value);
            checkbox.closest('label')?.classList.toggle('selected', checkbox.checked);
        });
        form.elements.notes.value = plan.notes || '';
        packageSelect.classList.toggle('has-selection', Boolean(packageSelect.value));
        renderQuote();
    }

    const editSavedPlan = () => {
        restoreInputs(getPlan());
        order = null;
        bookingError.textContent = '';
        showStep('form');
        form.elements.date.focus();
    };
    savedEdits.forEach((container) => {
        container.querySelector('[data-edit-saved-plan]')?.addEventListener('click', editSavedPlan);
    });

    planner.addEventListener('lb:catalog-select', () => {
        order = null;
        showStep('form');
    });

    function showStep(step) {
        form.hidden = step !== 'form';
        result.hidden = step !== 'result';
        payment.hidden = step !== 'payment';
        ticket.hidden = step !== 'ticket';
        actions.hidden = step !== 'ticket' || !order?.code;
        returnTicket.hidden = step !== 'result' || !order?.code;

        steps.querySelectorAll('[data-step-label]').forEach((label) => {
            label.classList.toggle('current', label.dataset.stepLabel === step);
        });

        surface.scrollTop = 0;
        const activeScreen = { form, result, payment, ticket }[step];
        activeScreen?.querySelector('h3')?.focus({ preventScroll: true });
    }

    function setError(input, element, message) {
        element.textContent = message;
        input.setAttribute('aria-invalid', String(Boolean(message)));
    }

    function renderQuote() {
        const item = findPackage(packageSelect.value);
        const visitors = Number(visitorsInput.value);

        quote.hidden = !item;
        if (!item) return;

        const fields = {
            destination: item.destination,
            meeting: item.meeting,
            time: item.time,
            price: `${money(item.price)} ${unit(item)}`,
            calculation: '',
            total: 'Isi jumlah pengunjung antara 1–999 orang.',
        };

        if (Number.isInteger(visitors) && visitors >= 1 && visitors <= 999) {
            const price = calculatePrice(item, visitors);
            fields.calculation = `${price.quantityLabel} × ${money(item.price)}`;
            fields.total = money(price.total);
        }

        writeFields(quote, 'data-quote', fields);
    }

    function renderSummary() {
        const plan = getPlan();
        const item = findPackage(plan?.bookingPackageId);

        summary.hidden = !item;
        bookingError.textContent = '';
        if (!item) return;

        const price = calculatePrice(item, plan.visitors);

        writeFields(summary, 'data-summary', {
            title: item.title,
            destination: item.destination,
            meeting: item.meeting,
            schedule: `${plan.dateLabel || plan.date} · ${item.time}`,
            calculation: `${price.quantityLabel} × ${money(item.price)}`,
            total: money(price.total),
        });
    }

    function updateMethodButtons(activeId) {
        for (const button of methodButtons) {
            const active = button.dataset.paymentMethod === activeId;
            button.setAttribute('aria-pressed', String(active));
            button.classList.toggle('primary', active);
            button.classList.toggle('planner-outline', !active);
        }
        const isExtra = Boolean(activeId && !['qris', 'cash'].includes(activeId));
        moreButton.classList.toggle('primary', isExtra);
        moreButton.classList.toggle('planner-outline', !isExtra);
    }

    function resetPayment() {
        paymentDetails.hidden = true;
        paymentInstructions.replaceChildren();
        confirmButton.disabled = true;
        confirmButton.textContent = 'Buat Pembayaran';
        paymentFeedback.textContent = 'Pilih metode pembayaran untuk melanjutkan.';
        extraMethods.hidden = true;
        moreButton.setAttribute('aria-expanded', 'false');
        updateMethodButtons(null);
    }

    moreButton.addEventListener('click', () => {
        extraMethods.hidden = !extraMethods.hidden;
        moreButton.setAttribute('aria-expanded', String(!extraMethods.hidden));
        if (!extraMethods.hidden) extraMethods.querySelector('button')?.focus();
    });

    function selectPaymentMethod(id) {
        const method = PAYMENT_METHODS.find((item) => item.id === id);
        if (!order || order.code || order.remote || order.busy || payment.hidden || !method) return;

        order.method = method;
        updateMethodButtons(id);

        payment.querySelector('[data-payment-method-name]').textContent = method.label;
        payment.querySelector('[data-payment-method-amount]').textContent =
            `Total pembayaran: ${order.total}`;

        paymentDetails.hidden = false;
        paymentFeedback.textContent = '';
        confirmButton.disabled = false;
        confirmButton.textContent = 'Buat Pembayaran';

        if (method.type === 'category') {
            extraMethods.hidden = false;
            moreButton.setAttribute('aria-expanded', 'true');
            paymentDetails.hidden = false;
            confirmButton.disabled = true;
            paymentInstructions.innerHTML = `
                <p>Pilih salah satu bank di bagian <strong>Transfer Bank</strong> pada menu di bawah.</p>
            `;
            return;
        }

        if (id === 'cash' || SIMULATION_METHODS.includes(id)) {
            confirmButton.textContent = id === 'cash' ? 'Konfirmasi Bayar di Lokasi' : 'Selesaikan Pengujian';
            paymentInstructions.innerHTML = id === 'cash' ? '<p>Bayar tunai di lokasi. Tiket pengujian akan berstatus belum dibayar. Tidak ada uang yang ditagihkan.</p>' : '<p>Pengujian metode ' + method.label + '. Tidak terhubung ke Midtrans, tidak ada nomor rekening atau transaksi uang sungguhan.</p>';
            return;
        }
        const notice = ACTIVE_METHODS.includes(id) ? '<p class="lb-payment-helper">Tekan Buat Pembayaran untuk memperoleh informasi pembayaran Sandbox.</p>' : '<p class="lb-payment-helper">Metode ini belum tersedia. Jangan mengirim dana.</p>';
        if (method.type === 'qr') {
            paymentInstructions.innerHTML = `<div class="lb-pay-credential">${paymentIcon('qr')}<strong>QRIS</strong><span>Tekan Buat Pembayaran untuk mendapatkan QRIS</span></div>${instruction('Cara pembayaran QRIS', ['Buka aplikasi yang mendukung QRIS.', 'Pindai kode QR transaksi.', 'Periksa nominal dan konfirmasi pembayaran.'])}`;
        } else if (method.type === 'cash') {
            paymentInstructions.innerHTML = `${notice}${instruction('Pembayaran di lokasi', ['Hubungi petugas untuk memastikan ketersediaan.', 'Bayar kepada petugas resmi.', 'Tunggu konfirmasi penerimaan dana.'])}`;
        } else if (method.type === 'wallet') {
            paymentInstructions.innerHTML = `<div class="lb-pay-credential">${methodMark(method)}<span>Tautan pembayaran</span></div>${notice}${instruction('Cara pembayaran ' + method.label, ['Buka tautan pembayaran resmi saat tersedia.', 'Periksa nominal dan identitas penerima.', 'Konfirmasi melalui aplikasi penyedia.'])}`;
        } else if (method.type === 'bank') {
            paymentInstructions.innerHTML = `<div class="lb-pay-credential">${methodMark(method)}<strong>${id === 'mandiri' ? 'Kode pembayaran tagihan' : 'Nomor Virtual Account'}</strong><span>Belum tersedia</span><button type="button" class="button planner-outline" disabled>Salin nomor</button></div>${notice}${instruction('Mobile Banking', ['Buka aplikasi bank.', 'Pilih menu pembayaran sesuai jenis tagihan.', 'Masukkan nomor pembayaran resmi.', 'Periksa nominal dan konfirmasi.'])}${instruction('ATM', ['Pilih menu pembayaran yang sesuai.', 'Masukkan nomor pembayaran resmi.', 'Periksa nominal dan konfirmasi.'])}`;
        }
    }

    nameInput.addEventListener('input', () => {
        setError(nameInput, nameError, '');
    });

    packageSelect.addEventListener('change', () => {
        setError(packageSelect, packageError, '');
        packageSelect.classList.toggle('has-selection', Boolean(packageSelect.value));
        renderQuote();
    });

    visitorsInput.addEventListener('input', renderQuote);
    visitorsInput.addEventListener('change', renderQuote);

    const createPlanButton = form.querySelector('.planner-actions button');
    if (createPlanButton) {
        createPlanButton.type = 'submit';
        createPlanButton.disabled = false;
        if (!form.querySelector('[data-planner-submit-feedback]')) {
            form.querySelector('.planner-actions').insertAdjacentHTML('afterend',
                '<p class="lb-planner-submit-feedback" data-planner-submit-feedback role="alert" hidden></p>');
        }
        form.addEventListener('input', () => {
            const feedback = form.querySelector('[data-planner-submit-feedback]');
            if (feedback) feedback.hidden = true;
        });
        form.addEventListener('change', () => {
            const feedback = form.querySelector('[data-planner-submit-feedback]');
            if (feedback) feedback.hidden = true;
        });
    }

    planner.addEventListener('lb:plan-ready', (event) => {
        const plan = getPlan();
        if (!plan) return;
        const saved = Boolean(event.detail?.isSaved);
        if (saved) restoreInputs(plan);
        const currentPlan = {
            ...plan,
            bookingName: saved ? (plan.bookingName || '') : nameInput.value.trim(),
            bookingPackageId: saved ? (plan.bookingPackageId || '') : packageSelect.value,
        };
        planner.dataset.currentPlan = JSON.stringify(currentPlan);
        order = null;
        renderSummary();
        const missingBooking = !currentPlan.bookingName || !findPackage(currentPlan.bookingPackageId);
        savedEdits.forEach((container) => { container.hidden = !saved && !missingBooking; });
        if (saved && missingBooking) {
            bookingError.textContent = 'Rencana tersimpan belum memiliki nama pemesan atau paket. Tekan Ubah Rencana untuk melengkapinya.';
        }
        showStep('result');
    });

    editButton?.addEventListener('click', () => {
        const plan = getPlan();

        nameInput.value = plan?.bookingName || '';
        packageSelect.value = findPackage(plan?.bookingPackageId)
            ? plan.bookingPackageId
            : '';

        setError(nameInput, nameError, '');
        setError(packageSelect, packageError, '');
        packageSelect.classList.toggle('has-selection', Boolean(packageSelect.value));
        renderQuote();
    });

    savedButton?.addEventListener('click', () => {
        order = null;
        renderSummary();
    });

    startButton.addEventListener('click', () => {
        const plan = getPlan();
        if (!plan) return;

        const item = findPackage(plan.bookingPackageId);

        if (!plan.bookingName || !item) {
            bookingError.textContent =
                'Nama pemesan atau paket belum lengkap. Tekan Ubah Rencana untuk melengkapinya.';
            savedEdits.forEach((container) => { container.hidden = false; });
            const editControl = result.querySelector('.lb-saved-edit-bottom [data-edit-saved-plan]');
            editControl?.focus();
            return;
        }

        const key = planner.dataset.currentPlan;

        if (order?.key === key) {
            showStep(order.code ? 'ticket' : 'payment');
            return;
        }

        const price = calculatePrice(item, plan.visitors);

        order = {
            key,
            title: item.title,
            owner: plan.bookingName,
            schedule: `${plan.dateLabel || plan.date} · ${item.time}`,
            destination: item.destination,
            meeting: item.meeting,
            group: item.capacity
                ? `${plan.visitors} pengunjung · ${price.quantityLabel}`
                : `${plan.visitors} pengunjung`,
            total: money(price.total),
            method: null,
            code: null,
            requestCode: crypto.randomUUID(),
            remote: null,
            busy: false,
        };

        payment.querySelector('[data-payment-summary]').textContent =
            `${order.title} · ${order.schedule} · ${order.group}`;
        payment.querySelector('[data-payment-total]').textContent = order.total;

        resetPayment();
        showStep('payment');
    });

    for (const button of methodButtons) {
        button.addEventListener('click', () => selectPaymentMethod(button.dataset.paymentMethod));
    }

    async function paymentRequest(url, body) {
        const response = await fetch(url, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content }, ...(body ? { body: JSON.stringify(body) } : {}) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Pembayaran belum dapat diproses.');
        return data;
    }

    function refreshCountdown() {
        const el = paymentInstructions.querySelector('[data-lb-expiry]');
        if (!el) return;
        const left = Math.max(0, Math.ceil((Number(el.dataset.lbExpiry) - Date.now()) / 1000));
        const h = String(Math.floor(left / 3600)).padStart(2, '0');
        const m = String(Math.floor(left % 3600 / 60)).padStart(2, '0');
        const sec = String(left % 60).padStart(2, '0');
        el.textContent = left ? `${h}:${m}:${sec}` : 'Batas waktu tercapai — periksa status';
    }
    setInterval(refreshCountdown, 1000);
    function renderRemote(data) {
        paymentInstructions.replaceChildren();
        const panel = document.createElement('div');
        panel.className = 'lb-pay-credential';
        const label = document.createElement('strong');
        label.textContent = data.order_id;
        const provider = PAYMENT_METHODS.find(m => m.id === data.method);
        if (provider) panel.insertAdjacentHTML('beforeend', methodMark(provider));
        panel.append(label);
        if (data.status === 'pending' && data.expiry_at && Number.isFinite(Date.parse(data.expiry_at))) {
            const expiry = document.createElement('div'); expiry.className = 'lb-payment-expiry';
            const heading = document.createElement('span'); heading.textContent = 'Sisa waktu pembayaran';
            const counter = document.createElement('strong'); counter.dataset.lbExpiry = String(Date.parse(data.expiry_at));
            const date = document.createElement('small'); date.textContent = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Makassar' }).format(new Date(data.expiry_at)) + ' WITA';
            expiry.append(heading, counter, date); panel.append(expiry);
        }
        if (data.status === 'failed') {
            const msg = document.createElement('p'); msg.className = 'lb-payment-failed';
            msg.textContent = data.failure_reason === 'expire' ? 'Pembayaran kedaluwarsa. Silakan buat pembayaran baru.' : 'Pembayaran tidak berhasil. Silakan coba kembali.';
            panel.append(msg);
        }
        if (data.qr_url && data.status === 'pending') {
            const qr = document.createElement('img');
            qr.src = data.qr_url; qr.alt = 'QRIS pembayaran Sandbox'; qr.className = 'lb-payment-qr';
            qr.width = 250; qr.height = 250;
            panel.append(qr);
            const copy = document.createElement('button');
            copy.type = 'button'; copy.className = 'button planner-outline'; copy.textContent = 'Salin tautan QRIS';
            copy.onclick = async () => { try { await navigator.clipboard.writeText(data.qr_url); copy.textContent = 'Tautan disalin'; } catch { paymentFeedback.textContent = 'Salin alamat gambar QR melalui browser.'; } };
            panel.append(copy);
        }
        if (data.va_number && data.status === 'pending') {
            for (const [name, value] of [['Kode perusahaan', data.biller_code], [data.biller_code ? 'Nomor tagihan' : 'Nomor Virtual Account', data.va_number]]) {
                if (!value) continue;
                const text = document.createElement('strong'); text.textContent = name + ': ' + value; panel.append(text);
                const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'button planner-outline'; copy.textContent = 'Salin ' + name;
                copy.onclick = async () => { try { await navigator.clipboard.writeText(value); copy.textContent = 'Disalin'; } catch { paymentFeedback.textContent = 'Salin nomor secara manual.'; } }; panel.append(copy);
            }
        }
        if (['gopay', 'shopeepay'].includes(data.method) && data.status === 'pending') {
            for (const action of data.actions || []) {
                if (!['deeplink-redirect', 'generate-qr-code'].includes(action.name)) continue;
                let url; try { url = new URL(action.url); } catch { continue; }
                if (url.protocol !== 'https:') continue;
                const a = document.createElement('a'); a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'button planner-outline'; a.textContent = action.name === 'generate-qr-code' ? 'Buka QR pembayaran' : 'Buka pembayaran ' + order.method.label; panel.append(a);
            }
        }
        paymentInstructions.append(panel); refreshCountdown();
        if (data.status === 'pending') paymentInstructions.insertAdjacentHTML('beforeend', paymentGuide(data.method || order.method.id));
        paymentFeedback.textContent = data.status === 'failed' ? 'Pembayaran berakhir atau ditolak. Kamu dapat membuat pembayaran baru.' : data.status === 'unknown' || !(data.qr_url || data.va_number || data.actions?.length) ? 'Transaksi belum dapat dipastikan. Periksa status sebelum membuat pembayaran lain.' : 'Menunggu pembayaran.';
        confirmButton.textContent = data.status === 'failed' ? 'Buat Pembayaran Baru' : 'Periksa Status Pembayaran';
    }

    function issuePaidTicket(data) {
        order.code = data.ticket_code;
        writeFields(ticket, 'data-ticket', { title: order.title, group: order.group, owner: order.owner, schedule: order.schedule, destination: order.destination, meeting: order.meeting, code: order.code, method: order.method.label, total: money(data.amount) });
        downloadStatus.hidden = true;
        showStep('ticket');
        const banner = ticket.querySelector('.lb-ticket-confirmed');
        banner.textContent = data.status === 'awaiting_cash' ? 'Belum dibayar — Bayar tunai di lokasi' : data.status === 'simulated' ? 'Pengujian selesai · Tidak ada pembayaran nyata' : 'Pembayaran terkonfirmasi · Sandbox';
        if (data.status !== 'paid') return;
        const popup = document.createElement('div');
        popup.className = 'lb-payment-success-overlay';
        popup.innerHTML = `<div class="lb-payment-success-box" role="alertdialog" aria-modal="true" aria-label="Pembayaran berhasil"><svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true"><circle cx="40" cy="40" r="35" fill="#26824e"/><path d="m23 40 12 12 24-25" fill="none" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><h3>Pembayaran Berhasil!</h3><p>Pembayaran pengujian telah dikonfirmasi Midtrans.</p><button type="button" class="button primary">Lihat Tiket Digital</button></div>`;
        planner.append(popup);
        const close = popup.querySelector('button');
        close.onclick = () => { popup.remove(); ticket.querySelector('h3')?.focus(); };
        popup.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); close.focus(); } if (e.key === 'Escape') { e.stopPropagation(); popup.remove(); } });
        close.focus();
    }

    async function checkPayment() {
        if (!order?.remote || order.busy || order.code || payment.hidden) return;
        const current = order;
        current.busy = true; confirmButton.disabled = true;
        try {
            const data = await paymentRequest('/booking/payment/' + encodeURIComponent(current.remote.code));
            if (order !== current) return;
            current.remote = data;
            if (data.status === 'paid' && data.ticket_code) issuePaidTicket(data);
            else renderRemote(data);
        } catch (e) { if (order === current) paymentFeedback.textContent = 'Status belum dapat diperiksa. Coba lagi.'; }
        finally { current.busy = false; if (order === current) confirmButton.disabled = false; }
    }

    confirmButton.addEventListener('click', async () => {
        if (!order?.method || order.method.type === 'category' || payment.hidden || order.code || order.busy) return;
        if (order.remote?.status === 'failed') { order.remote = null; order.requestCode = crypto.randomUUID(); resetPayment(); selectPaymentMethod(order.method.id); return; }
        if (order.remote) { await checkPayment(); return; }
        const current = order, plan = getPlan();
        current.busy = true; confirmButton.disabled = true;
        paymentFeedback.textContent = ACTIVE_METHODS.includes(current.method.id) ? 'Menghubungi Midtrans…' : 'Menyimpan pemesanan pengujian…';
        try {
            const departure = [...form.elements.departure.options].find(o => o.dataset.query === plan.departureQuery || o.textContent.trim() === plan.departure.trim());
            const data = await paymentRequest('/booking/payment', { code: current.requestCode, method: current.method.id, customer_name: plan.bookingName, visit_date: plan.date, visitors: plan.visitors, package_code: plan.bookingPackageId, departure: departure?.value, activities: plan.activities, notes: plan.notes || null });
            if (order !== current) return;
            current.remote = data;
            payment.querySelector('[data-payment-total]').textContent = money(data.amount);
            if (['awaiting_cash', 'simulated', 'paid'].includes(data.status) && data.ticket_code) issuePaidTicket(data);
            else renderRemote(data);
        } catch (e) { if (order === current) paymentFeedback.textContent = e.message || 'Pembayaran belum dapat dibuat. Coba kembali.'; }
        finally { current.busy = false; if (order === current) confirmButton.disabled = false; }
    });
    setInterval(() => { if (planner.open && order?.remote?.status === 'pending') checkPayment(); }, 8000);

    // The original controls and their listeners remain intact, but are placed after the ticket.
    actions.querySelector('[data-view-plan]')?.addEventListener('click', () => {
        if (!order?.code) return;
        showStep('result');
    });
    actions.querySelector('[data-destination-detail]')?.addEventListener('click', () => {
        if (!order?.code) return;
        showStep('result');
        result.querySelector('[data-plan="destination-detail"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    actions.querySelector('[data-edit-plan]')?.addEventListener('click', () => {
        if (!order?.code) return;
        order = null;
        actions.hidden = true;
        showStep('form');
    });

    planner.querySelectorAll('[data-booking-back]').forEach((button) => {
        button.addEventListener('click', () => showStep('result'));
    });

    for (const downloadButton of downloadButtons) {
        downloadButton.addEventListener('click', async () => {
            if (!order?.code || ticket.hidden || downloadButtons.some((button) => button.disabled)) return;
            const code = order.code;
            const format = downloadButton.dataset.bookingDownload;
            downloadButtons.forEach((button) => { button.disabled = true; });
            downloadButton.textContent = format === 'png' ? 'Menyiapkan gambar…' : 'Menyiapkan PDF…';
            downloadStatus.hidden = true;
            try {
                const ticketCard = ticket.querySelector('[data-ticket-image]');
                if (format === 'png') await saveTicketPng(ticketCard, code);
                else await saveTicketPdf(ticketCard, code);
                downloadStatus.textContent = `Tiket ${format.toUpperCase()} berhasil disiapkan.`;
            } catch (error) {
                console.error(`[Lok Baintan] Gagal membuat tiket ${format}:`, error);
                downloadStatus.textContent = `Tiket ${format.toUpperCase()} gagal dibuat. Silakan coba lagi.`;
            } finally {
                downloadStatus.hidden = false;
                downloadButtons.forEach((button) => {
                    button.disabled = false;
                    button.textContent = button.dataset.bookingDownload === 'png'
                        ? 'Unduh Tiket Gambar (PNG)' : 'Unduh Tiket PDF';
                });
            }
        });
    }

    renderQuote();
}