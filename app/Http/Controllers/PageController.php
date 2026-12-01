<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Support\CommentOwnerIdentity;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Http\Request;
use Illuminate\View\View;

class PageController extends Controller
{
    public function home(Request $request): View
    {
        $data = $this->siteData();
        $data['page'] = 'beranda';
        $data['comments'] = $this->visitorComments($request);
        $data['commentModerator'] = $request->session()->get('comments_moderator') === true;
        $data['commentUploadLimits'] = $this->commentUploadLimits();

        return view('pages.home', $data);
    }

    public function developers(): View
    {
        $data = $this->siteData();
        $data['page'] = 'tim-pengembang';
        $data['developers'] = [
            [
                'name' => 'Fatimah Az Zahra',
                'nim' => '2410131120003',
                'program' => 'Pendidikan Komputer',
                'faculty' => 'FKIP, Universitas Lambung Mangkurat',
                'role' => 'UI/UX Designer & Web Developer',
                'description' => 'Mengembangkan ide dan konsep Lok Baintan Explorer, menyusun materi edukasi, merancang antarmuka dan pengalaman pengguna, serta mengembangkan website bersama tim.',
                'image' => file_exists(public_path('media/developers/Fatimah Az Zahra.jpg'))
                    ? asset('media/developers/Fatimah Az Zahra.jpg')
                    : asset('media/developer-placeholder.svg'),
            ],
            [
                'name' => 'Putri Fatimatul Amalia',
                'nim' => '2410131120005',
                'program' => 'Pendidikan Komputer',
                'faculty' => 'FKIP, Universitas Lambung Mangkurat',
                'role' => 'UI/UX Designer & Web Developer',
                'description' => 'Merancang desain tampilan dan pengalaman pengguna, menyusun materi informasi dan edukasi, serta berkolaborasi dalam pengembangan website Lok Baintan Explorer.',
                'image' => file_exists(public_path('media/developers/Putri Fatimatul Amalia.jpg'))
                    ? asset('media/developers/Putri Fatimatul Amalia.jpg')
                    : asset('media/developer-placeholder.svg'),
            ],
            [
                'name' => 'Nur Laily Azkiya',
                'nim' => '2410131220033',
                'program' => 'Pendidikan Komputer',
                'faculty' => 'FKIP, Universitas Lambung Mangkurat',
                'role' => 'UI/UX Designer & Web Developer',
                'description' => 'Menyusun dan mengorganisasi materi edukasi, berkontribusi dalam perancangan antarmuka dan pengalaman pengguna, serta mengembangkan website bersama tim.',
                'image' => file_exists(public_path('media/developers/Nur Laily Azkiya.jpg'))
                    ? asset('media/developers/Nur Laily Azkiya.jpg')
                    : asset('media/developer-placeholder.svg'),
            ],
        ];

        return view('pages.developers', $data);
    }

    public function about(): View
    {
        return $this->page('pages.about', 'tentang');
    }

    public function explore(): View
    {
        return $this->page('pages.explore', 'jelajah');
    }

    public function wetlands(): View
    {
        return $this->page('pages.wetlands', 'lahan-basah');
    }

    public function wetlandDetail(string $slug): View
    {
        $data = $this->siteData();
        $lesson = collect($data['wetlandLessons'])->firstWhere('slug', $slug);

        abort_if($lesson === null, 404);

        $index = array_search($slug, array_column($data['wetlandLessons'], 'slug'), true);
        $data['page'] = 'lahan-basah';
        $data['lesson'] = $lesson;
        $data['previousLesson'] = $index > 0 ? $data['wetlandLessons'][$index - 1] : null;
        $data['nextLesson'] = $index < count($data['wetlandLessons']) - 1 ? $data['wetlandLessons'][$index + 1] : null;

        return view('pages.wetland-detail', $data);
    }

    public function gallery(): View
    {
        return $this->page('pages.gallery', 'galeri');
    }

    public function guide(): View
    {
        return $this->page('pages.guide', 'panduan');
    }

    private function page(string $view, string $page): View
    {
        $data = $this->siteData();
        $data['page'] = $page;

        return view($view, $data);
    }

    private function visitorComments(Request $request): \Illuminate\Contracts\Pagination\LengthAwarePaginator
    {
        $comments = Comment::withTrashed()
            ->whereNull('parent_id')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10, ['*'], 'comments');
        $ownerHash = CommentOwnerIdentity::hash($request);
        $isModerator = $request->session()->get('comments_moderator') === true;
        $frontier = $comments->getCollection();

        for ($depth = 0; $depth <= 5 && $frontier->isNotEmpty(); $depth++) {
            foreach ($frontier as $comment) {
                $comment->setAttribute(
                    'can_delete',
                    $isModerator || (is_string($comment->owner_token_hash)
                        && hash_equals($comment->owner_token_hash, $ownerHash)),
                );
            }

            $replies = Comment::withTrashed()
                ->whereIn('parent_id', $frontier->modelKeys())
                ->orderBy('created_at')
                ->orderBy('id')
                ->get();
            $repliesByParent = $replies->groupBy('parent_id');

            foreach ($frontier as $comment) {
                $comment->setRelation(
                    'replies',
                    $repliesByParent->get($comment->getKey(), new EloquentCollection()),
                );
            }

            $frontier = $replies;
        }

        return $comments;
    }

    private function commentUploadLimits(): array
    {
        $uploadLimit = (string) ini_get('upload_max_filesize');
        $postLimit = (string) ini_get('post_max_size');
        $uploadBytes = $this->iniBytes($uploadLimit);
        $postBytes = $this->iniBytes($postLimit);
        $postAllowsPhoto = $postBytes === 0 || $postBytes >= 6 * 1024 * 1024;
        $postAllowsVideo = $postBytes === 0 || $postBytes >= 26 * 1024 * 1024;

        return [
            'upload' => $uploadLimit,
            'post' => $postLimit,
            'storage_linked' => file_exists(public_path('storage')),
            'photos_supported' => $uploadBytes >= 5 * 1024 * 1024 && $postAllowsPhoto,
            'videos_supported' => $uploadBytes >= 25 * 1024 * 1024 && $postAllowsVideo,
        ];
    }

    private function iniBytes(string $value): int
    {
        $value = trim($value);
        if ($value === '') {
            return 0;
        }

        $unit = strtolower(substr($value, -1));
        $size = (int) $value;

        return match ($unit) {
            'g' => $size * 1024 * 1024 * 1024,
            'm' => $size * 1024 * 1024,
            'k' => $size * 1024,
            default => $size,
        };
    }

    private function siteData(): array
    {
        $images = [
            'hero' => '/media/market-aerial.webp',
            'river' => '/media/martapura-klotok.webp',
            'boats' => '/media/market-boats.webp',
            'canoe' => '/media/market-riverside.webp',
            'morning' => '/media/market-dawn.webp',
            'klotok' => '/media/martapura-klotok.webp',
            'vendor' => '/media/market-vendors.webp',
            'village' => '/media/river-houses.webp',
            'woman' => '/media/banjar-traders.webp',
            'fruit' => '/media/local-bananas.webp',
            'tropical' => '/media/martapura-palms.webp',
            'panorama' => '/media/market-panorama.webp',
            'port' => '/media/market-port.webp',
            'bridge' => '/media/martapura-bridge.webp',
            'dawn' => '/media/martapura-dawn.webp',
        ];

        $activities = [
            [
                'title' => 'Menyaksikan Aktivitas Pasar Terapung',
                'short' => 'Lihat para pedagang mengayuh jukung berisi hasil kebun dan kuliner Banjar di tengah riuh pagi.',
                'image' => $images['hero'],
                'tag' => 'Budaya & Tradisi',
                'time' => 'Pagi hari',
                'experience' => 'Melihat hasil kebun berpindah dari jukung ke jukung, mendengar tawar-menawar, dan menyapa pedagang dengan santun.',
                'preparation' => 'Siapkan uang tunai pecahan kecil dan minta izin sebelum memotret. Jangan menghalangi perahu yang sedang berdagang.',
            ],
            [
                'title' => 'Menyusuri Sungai dengan Klotok',
                'short' => 'Rasakan perjalanan menyusuri Martapura, melintasi rumah panggung dan kehidupan tepian sungai.',
                'image' => $images['klotok'],
                'tag' => 'Susur Sungai',
                'time' => 'Pagi–siang',
                'experience' => 'Mengamati rumah tepian sungai, perahu warga, dan pepohonan dari klotok yang menyusuri aliran Martapura.',
                'preparation' => 'Konfirmasikan titik berangkat dan rute dengan operator setempat. Ikuti arahan awak, jaga keseimbangan, dan gunakan pelampung bila tersedia.',
            ],
            [
                'title' => 'Mengenal Kuliner Khas Banjar',
                'short' => 'Temukan wadai tradisional, buah segar, dan cita rasa lokal yang dijajakan langsung dari jukung.',
                'image' => $images['fruit'],
                'tag' => 'Kuliner',
                'time' => 'Pagi hari',
                'experience' => 'Mengenali wadai Banjar, bertanya tentang sajian yang tersedia, serta melihat buah dan hasil kebun yang dibawa pedagang.',
                'preparation' => 'Bawa uang tunai secukupnya. Tanyakan bahan makanan bila memiliki alergi dan bawa wadah guna ulang bila memungkinkan.',
            ],
            [
                'title' => 'Menikmati Suasana Pagi di Sungai Martapura',
                'short' => 'Saksikan kabut tipis dan cahaya keemasan membingkai aktivitas sungai yang perlahan terbangun.',
                'image' => $images['morning'],
                'tag' => 'Fotografi',
                'time' => 'Fajar',
                'experience' => 'Menikmati perubahan cahaya di permukaan air dan menyaksikan kehidupan sungai berangsur ramai menjelang pagi.',
                'preparation' => 'Periksa cuaca sebelum berangkat, lindungi kamera dari percikan air, dan gunakan pakaian yang nyaman untuk perjalanan pagi.',
            ],
        ];

        $gallery = [
            ['src' => $images['hero'], 'title' => 'Pagi di Lok Baintan', 'cat' => 'Pasar Terapung', 'tall' => true],
            ['src' => $images['woman'], 'title' => 'Cerita dari Atas Jukung', 'cat' => 'Budaya Banjar'],
            ['src' => $images['morning'], 'title' => 'Cahaya Pertama Martapura', 'cat' => 'Sungai & Alam'],
            ['src' => $images['fruit'], 'title' => 'Warna Hasil Kebun', 'cat' => 'Pasar Terapung', 'tall' => true],
            ['src' => $images['canoe'], 'title' => 'Kayuhan Kehidupan', 'cat' => 'Budaya Banjar'],
            ['src' => $images['tropical'], 'title' => 'Tepian Hijau Martapura', 'cat' => 'Sungai & Alam', 'tall' => true],
            ['src' => $images['village'], 'title' => 'Permukiman Tepian Air', 'cat' => 'Sungai & Alam'],
            ['src' => $images['port'], 'title' => 'Pertemuan di Pasar Pagi', 'cat' => 'Pasar Terapung'],
            ['src' => $images['boats'], 'title' => 'Jukung-Jukung yang Bertemu', 'cat' => 'Pasar Terapung', 'tall' => true],
            ['src' => $images['bridge'], 'title' => 'Menyeberangi Martapura', 'cat' => 'Budaya Banjar'],
        ];

        $destinations = [
            ['id' => 'pasar', 'name' => 'Pasar Terapung Lok Baintan', 'query' => 'Pasar Terapung Lok Baintan, Sungai Tabuk, Kabupaten Banjar, Kalimantan Selatan', 'area' => 'Kabupaten Banjar, Kalimantan Selatan', 'description' => 'Ruang perdagangan di atas jukung di Sungai Martapura. Datang pada pagi hari dan konfirmasikan akses tepian sungai dengan warga atau operator setempat.'],
            ['id' => 'desa', 'name' => 'Desa Lok Baintan', 'query' => 'Desa Lok Baintan, Sungai Tabuk, Kabupaten Banjar, Kalimantan Selatan', 'area' => 'Kabupaten Banjar, Kalimantan Selatan', 'description' => 'Desa tepian Sungai Martapura yang menjadi bagian dari kehidupan pasar terapung. Hormati ruang tinggal warga; akses desa tidak selalu sama dengan titik naik perahu.'],
            ['id' => 'siring', 'name' => 'Siring Menara Pandang Banjarmasin', 'query' => 'Siring Menara Pandang, Jalan Kapten Piere Tendean, Banjarmasin, Kalimantan Selatan', 'area' => 'Jalan Piere Tendean, Banjarmasin', 'description' => 'Kawasan wisata tepian sungai di pusat Banjarmasin, terpisah dari Lok Baintan. Jika ingin melanjutkan dengan klotok, pastikan titik naik dan ketersediaannya langsung kepada operator.'],
        ];

        $creditsPath = resource_path('data/media-credits.json');
        $credits = json_decode(file_get_contents($creditsPath), true, flags: JSON_THROW_ON_ERROR);

        $wetlandOrganisms = [
            [
                'name' => 'Nipah',
                'category' => 'Flora pesisir & tepian perairan',
                'image' => 'https://upload.wikimedia.org/wikipedia/commons/4/4e/Nypa_fruticans_with_fruits_%28Bohol%2C_Philippines%29.jpg',
                'description' => 'Nipah merupakan tumbuhan beradaptasi pada lingkungan berair atau payau. Pola pertumbuhannya menggambarkan hubungan vegetasi pesisir dengan aliran air, namun kehadirannya di Lok Baintan perlu konfirmasi lapangan.',
                'details' => [
                    'Nipah adalah palma yang tumbuh pada lingkungan basah, terutama wilayah tepian air yang dipengaruhi genangan atau kadar garam tertentu. Daunnya panjang dan tumbuh berumpun.',
                    'Vegetasi seperti nipah dapat membantu menyediakan tempat berlindung bagi organisme kecil dan menjaga hubungan antara tanah, air, serta tumbuhan di tepian. Manfaat bagi manusia dapat berupa bahan kerajinan atau bagian tanaman yang dimanfaatkan secara lokal, bergantung pada pengetahuan dan aturan setempat.',
                    'Perubahan habitat, pencemaran, dan pengambilan yang tidak terkendali dapat memengaruhi keberlanjutan tumbuhan ini. Keberadaan nipah secara khusus di Lok Baintan tetap perlu diverifikasi melalui observasi lapangan atau sumber ilmiah.',
                ],
            ],
            [
                'name' => 'Ikan air tawar',
                'category' => 'Fauna sungai',
                'image' => 'https://upload.wikimedia.org/wikipedia/commons/d/d1/Rasboratornieri2.jpg',
                'description' => 'Ikan dan organisme air menjadi bagian dari jaring kehidupan sungai. Identitas spesies setempat sebaiknya dikonfirmasi melalui observasi atau sumber ilmiah sebelum dicantumkan sebagai fakta lokasi.',
                'details' => [
                    'Ikan air tawar bergantung pada kualitas air, ketersediaan makanan, tempat berlindung, dan kondisi tepian sungai. Setiap perubahan pada habitat perairan dapat memengaruhi cara organisme tumbuh dan mencari makan.',
                    'Dalam rantai makanan, ikan dapat berperan sebagai pemakan tumbuhan atau hewan kecil sekaligus menjadi sumber makanan bagi organisme lain. Bagi masyarakat, ikan juga dapat berkaitan dengan pangan dan mata pencaharian, tanpa berarti semua spesies memiliki peran atau nilai yang sama.',
                    'Sampah, pencemaran, perubahan aliran, dan hilangnya habitat dapat mengurangi kualitas lingkungan ikan. Spesies tertentu di Lok Baintan tidak dicantumkan di sini karena memerlukan data pendukung.',
                ],
            ],
            [
                'name' => 'Burung air',
                'category' => 'Fauna lahan basah',
                'image' => 'https://upload.wikimedia.org/wikipedia/commons/e/e2/Egretta_garzetta_%28Little_Egret%29_Kuntul_kecil.jpg',
                'description' => 'Burung yang mencari makan di tepian dapat menunjukkan kesehatan habitat dan ketersediaan makanan. Penampakan spesies berbeda mengikuti musim, cuaca, dan kondisi sungai.',
                'details' => [
                    'Burung air adalah kelompok burung yang bergantung pada perairan, tepian, rawa, atau habitat basah untuk mencari makan, beristirahat, atau berkembang biak. Bentuk paruh dan kaki pada beberapa jenis membantu mereka beradaptasi dengan lingkungan tersebut.',
                    'Kehadiran burung dapat berkaitan dengan ketersediaan ikan kecil, serangga, tumbuhan, atau hewan air lainnya. Karena itu, perubahan habitat dan sumber makanan dapat memengaruhi pola kemunculan burung dari waktu ke waktu.',
                    'Menjaga tepian sungai, mengurangi gangguan, dan tidak membuang sampah membantu mempertahankan habitat. Spesies burung tertentu di Lok Baintan tetap perlu dikonfirmasi melalui pengamatan atau referensi yang dapat dipertanggungjawabkan.',
                ],
            ],
        ];

        $wetlandLessons = [
            [
                'number' => '01',
                'slug' => 'sungai-martapura-dan-lingkungan-lahan-basah',
                'eyebrow' => 'Bentang Air',
                'title' => 'Sungai Martapura dan lingkungan lahan basah',
                'intro' => 'Memahami sungai sebagai bagian dari ekosistem yang menyimpan air, mendukung kehidupan, dan membentuk ruang hidup masyarakat.',
                'image' => $images['panorama'],
                'image_alt' => 'Bentang hijau di sepanjang Sungai Martapura',
                'sections' => [
                    ['title' => 'Apa yang dimaksud lahan basah?', 'body' => 'Lahan basah adalah wilayah yang dipengaruhi keberadaan air, baik secara tetap maupun musiman. Rawa, tepian sungai, genangan, dan dataran banjir memiliki tanah, tumbuhan, serta hewan yang beradaptasi dengan kondisi basah.', 'additional' => ['Dalam pengertian Konvensi Lahan Basah, cakupan lahan basah juga meliputi perairan alami dan buatan. Ciri pentingnya bukan sekadar adanya air, melainkan pengaruh air terhadap kondisi habitat. Karena itu, sungai dan kawasan tepiannya dapat dipelajari sebagai bagian dari bentang lahan basah.']],
                    ['title' => 'Satu sistem yang saling terhubung', 'body' => 'Sungai Martapura tidak berdiri sendiri. Alirannya berhubungan dengan tepian, vegetasi, permukiman, kebun, dan jalur air lain di Kalimantan Selatan. Ketika air membawa sedimen atau sampah, dampaknya dapat dirasakan oleh bagian ekosistem yang lain.', 'additional' => ['Sebagai contoh, vegetasi tepian memberikan tempat berlindung bagi organisme, sedangkan aliran air menghubungkan habitat tersebut dengan bagian sungai lainnya. Perubahan pada satu bagian perlu dipahami bersama kondisi bagian lain, bukan sebagai kejadian yang terpisah.']],
                    ['title' => 'Fungsi bagi masyarakat', 'body' => 'Lahan basah membantu menyimpan air, menyediakan ruang bagi organisme, dan mendukung kegiatan ekonomi di tepian sungai. Di Lok Baintan, hubungan itu terlihat dari pasar terapung, kebun, transportasi air, serta permukiman yang mengikuti karakter sungai.', 'additional' => ['Manfaat lahan basah meliputi penyediaan air, pangan, habitat keanekaragaman hayati, dan pengaturan banjir. Manfaat ini dikenal sebagai jasa ekosistem. Di lingkungan sungai, pemanfaatan oleh manusia perlu memperhatikan kemampuan ekosistem untuk tetap menjalankan fungsinya.']],
                ],
                'insight' => 'Air yang terlihat tenang tetap bekerja sebagai bagian dari sistem: menghubungkan habitat, membawa material, dan menyediakan ruang bagi aktivitas manusia.',
                'connection' => 'Pasar Terapung Lok Baintan tumbuh di atas sungai yang menjadi ruang pertemuan. Jukung pedagang, perjalanan menuju pasar, dan hasil kebun menunjukkan bahwa kesehatan Sungai Martapura berhubungan langsung dengan kehidupan ekonomi dan budaya Banjar.',
                'challenge' => 'Perubahan tata guna lahan, sampah, dan pencemaran dapat mengurangi kualitas tepian serta mengganggu organisme air. Pengamatan lokal perlu dilengkapi data lapangan sebelum kondisi tertentu disimpulkan sebagai fakta kawasan.',
                'references' => [
                    ['title' => 'The importance of wetlands', 'publisher' => 'Convention on Wetlands', 'description' => 'Fungsi dan manfaat ekosistem lahan basah.', 'url' => 'https://www.ramsar.org/about/our-mission/importance-wetlands'],
                    ['title' => 'The wise use of wetlands', 'publisher' => 'Convention on Wetlands', 'description' => 'Prinsip pemanfaatan dan pelestarian lahan basah.', 'url' => 'https://www.ramsar.org/about/our-mission/wise-use-wetlands'],
                    ['title' => 'Eksotika Pasar Terapung Lok Baintan', 'publisher' => 'Dinas Kebudayaan Kepemudaan Olahraga dan Pariwisata Kabupaten Banjar', 'description' => 'Perdagangan tradisional dan akses menuju pasar terapung.', 'url' => 'https://disbudporapar.banjarkab.go.id/eksotika-pasar-terapung-lok-baintan/'],
                ],
                'conclusion' => 'Sungai Martapura adalah bagian dari lingkungan lahan basah sekaligus ruang hidup. Menjaganya berarti menjaga habitat, jalur mobilitas, dan keberlanjutan kehidupan masyarakat Lok Baintan.',
            ],
            [
                'number' => '02',
                'slug' => 'sungai-sebagai-jalur-kehidupan',
                'eyebrow' => 'Mobilitas',
                'title' => 'Sungai sebagai jalur kehidupan',
                'intro' => 'Bagi masyarakat sungai, perjalanan di atas air bukan sekadar pengalaman wisata, tetapi bagian dari cara bekerja, bertemu, dan mengakses kebutuhan sehari-hari.',
                'image' => $images['klotok'],
                'image_alt' => 'Klotok melintas di Sungai Martapura',
                'sections' => [
                    ['title' => 'Jalur transportasi yang beradaptasi', 'body' => 'Jukung dan klotok menyesuaikan diri dengan karakter perairan. Keduanya dapat digunakan untuk membawa orang, barang, dan hasil kebun melalui jalur yang menghubungkan kampung-kampung tepian sungai.', 'additional' => ['Jukung merupakan perahu tradisional tanpa mesin, sedangkan kelotok menggunakan mesin. Perbedaan cara penggerak ini memengaruhi kebutuhan tenaga, penggunaan bahan bakar, serta cara mengatur perjalanan. Pemilihan sarana transportasi perlu mempertimbangkan tujuan, kondisi air, dan keselamatan penumpang.']],
                    ['title' => 'Ruang sosial dan perdagangan', 'body' => 'Perjalanan sungai mempertemukan warga, pedagang, keluarga, dan pengunjung. Pasar terapung memperlihatkan bagaimana fungsi transportasi dan perdagangan dapat berlangsung dalam ruang yang sama.', 'additional' => ['Di pasar terapung, perahu tidak hanya membawa pedagang menuju pasar, tetapi juga menjadi tempat menawarkan barang. Pertemuan penjual dan pembeli di perairan memperlihatkan hubungan antara mobilitas dan aktivitas ekonomi. Pengunjung dapat mengamati bagaimana ruang sungai digunakan bersama.']],
                    ['title' => 'Perubahan dan keberlanjutan', 'body' => 'Jalan darat dan kendaraan modern memperluas pilihan mobilitas, tetapi tidak menghapus nilai sungai bagi kawasan tepian air. Keselamatan pelayaran, akses yang adil, dan kualitas lingkungan perlu dijaga bersama.', 'additional' => ['Penelitian pemetaan Pasar Terapung Lok Baintan mencatat adanya akses melalui jalur darat dan air. Kedua jalur dapat saling melengkapi. Pelestarian transportasi tradisional tidak berarti menolak perkembangan jalan darat, melainkan menjaga pilihan mobilitas yang sesuai dengan kebutuhan masyarakat.']],
                ],
                'insight' => 'Satu perjalanan dengan perahu dapat menghubungkan beberapa kebutuhan sekaligus: berpindah, mengantar barang, bertemu orang, dan menjaga relasi antarkampung.',
                'connection' => 'Di Lok Baintan, sungai menjadi penghubung antara permukiman, kebun, dan Pasar Terapung. Aktivitas jual beli di jukung juga merupakan peristiwa sosial yang memperkuat budaya sungai masyarakat Banjar.',
                'challenge' => 'Perairan yang padat, cuaca berubah, sampah terapung, dan berkurangnya minat generasi muda terhadap transportasi tradisional menjadi tantangan. Pengunjung perlu mengikuti arahan operator dan tidak mengganggu jalur perahu warga.',
                'references' => [
                    ['title' => 'Eksotika Pasar Terapung Lok Baintan', 'publisher' => 'Dinas Kebudayaan Kepemudaan Olahraga dan Pariwisata Kabupaten Banjar', 'description' => 'Perdagangan tradisional dan akses menuju pasar terapung.', 'url' => 'https://disbudporapar.banjarkab.go.id/eksotika-pasar-terapung-lok-baintan/'],
                    ['title' => 'Mapping Floating Market Lok Baintan dalam Mendukung Optimalisasi Penerapan Strategi Marketing untuk Meningkatkan Pendapatan Pedagang', 'publisher' => 'Garuda, portal publikasi ilmiah', 'description' => 'Hasil penelitian mengenai akses, transportasi, dan aktivitas perdagangan.', 'url' => 'https://garuda.kemdiktisaintek.go.id/documents/detail/3971571'],
                    ['title' => 'The wise use of wetlands', 'publisher' => 'Convention on Wetlands', 'description' => 'Prinsip pemanfaatan dan pelestarian lahan basah.', 'url' => 'https://www.ramsar.org/about/our-mission/wise-use-wetlands'],
                ],
                'conclusion' => 'Sungai tetap menjadi jalur kehidupan ketika fungsi transportasi, perdagangan, dan ruang sosialnya dihormati. Keberlanjutan peran itu bergantung pada sungai yang aman, bersih, dan dapat diakses masyarakat.',
            ],
            [
                'number' => '03',
                'slug' => 'kehidupan-ekonomi-masyarakat',
                'eyebrow' => 'Mata Pencaharian',
                'title' => 'Kehidupan ekonomi masyarakat',
                'intro' => 'Ekonomi di tepian sungai tumbuh dari hubungan antara hasil kebun, keterampilan berdagang, jaringan antarkampung, dan ruang pasar yang bergerak di atas air.',
                'image' => $images['vendor'],
                'image_alt' => 'Pedagang membawa hasil kebun di atas jukung',
                'sections' => [
                    ['title' => 'Ekonomi yang dekat dengan lingkungan', 'body' => 'Hasil kebun dan olahan rumahan dapat dibawa menggunakan jukung menuju titik pertemuan. Pola ini memanfaatkan akses sungai sekaligus mengandalkan pengetahuan lokal tentang waktu, arus, dan kebutuhan pembeli.', 'additional' => ['Dinas pariwisata Kabupaten Banjar menjelaskan bahwa pedagang menawarkan hasil pertanian, kebun, dan produksi rumah tangga dari atas jukung. Rangkaian kegiatan mulai dari menghasilkan barang, mengangkut, hingga menjualnya memperlihatkan keterkaitan sumber daya lingkungan dengan mata pencaharian.']],
                    ['title' => 'Pasar sebagai jaringan sosial', 'body' => 'Transaksi di pasar terapung bukan hanya pertukaran barang. Sapaan, kepercayaan, dan hubungan antarpedagang membentuk jaringan sosial yang membuat ekonomi lokal tetap lentur dan berakar pada komunitas.', 'additional' => ['Kajian Hendraswati tentang pedagang perempuan di Lok Baintan menyoroti nilai kejujuran, kerja keras, kemandirian, dan penghargaan terhadap waktu. Nilai tersebut membantu menjelaskan bahwa keberlangsungan perdagangan juga berkaitan dengan keterampilan dan kebiasaan sosial, bukan hanya ketersediaan barang.']],
                    ['title' => 'Wisata dan dampak lokal', 'body' => 'Kunjungan yang bertanggung jawab dapat mendukung pedagang setempat ketika dilakukan dengan wajar: membeli produk lokal, menghormati ruang kerja, dan tidak menawar secara tidak pantas atau mengganggu aktivitas perdagangan.', 'additional' => ['Pengembangan wisata dapat membuka peluang bagi pedagang, penyedia transportasi, serta usaha kecil. Namun manfaat tersebut tidak otomatis merata. Kajian mengenai ekonomi kreatif berbasis potensi lokal dan pariwisata berkelanjutan di kawasan ini memberikan dasar untuk mempertimbangkan pengembangan usaha yang melibatkan masyarakat.']],
                ],
                'insight' => 'Pasar terapung menunjukkan bahwa ruang ekonomi tidak selalu berupa bangunan tetap; ia dapat bergerak mengikuti ritme air, waktu, dan hubungan antarwarga.',
                'connection' => 'Sungai Martapura menyediakan akses bagi pedagang Lok Baintan untuk membawa hasil kebun dan bertemu pembeli. Aktivitas itu mempertemukan transportasi, budaya Banjar, dan mata pencaharian dalam satu ruang lahan basah.',
                'challenge' => 'Sampah, kualitas air yang menurun, perubahan akses, dan wisata yang tidak tertib dapat menambah beban bagi pedagang. Pengembangan wisata perlu memastikan manfaatnya kembali kepada masyarakat serta tidak mengganggu pasar sebagai ruang kerja.',
                'references' => [
                    ['title' => 'Eksotika Pasar Terapung Lok Baintan', 'publisher' => 'Dinas Kebudayaan Kepemudaan Olahraga dan Pariwisata Kabupaten Banjar', 'description' => 'Perdagangan tradisional dan akses menuju pasar terapung.', 'url' => 'https://disbudporapar.banjarkab.go.id/eksotika-pasar-terapung-lok-baintan/'],
                    ['title' => 'Etos Kerja Pedagang Perempuan Pasar Terapung Lok Baintan di Sungai Martapura', 'publisher' => 'Hendraswati, Jurnal Pendidikan dan Kebudayaan', 'description' => 'Kajian nilai kerja pedagang perempuan.', 'url' => 'https://jurnaldikbud.kemendikdasmen.go.id/index.php/jpnk/id/article/view/229'],
                    ['title' => 'Strategi Pengembangan Ekonomi Kreatif Perdesaan Berbasis Potensi Lokal untuk Meningkatkan Pendapatan di Kawasan Pasar Terapung Lok Baintan', 'publisher' => 'Ecoplan, Universitas Lambung Mangkurat', 'description' => 'Kajian pengembangan ekonomi berbasis potensi lokal.', 'url' => 'https://ecoplan.ulm.ac.id/index.php/iesp/article/view/1103'],
                    ['title' => 'Pariwisata dan SDG8 di Pasar Terapung Lok Baintan, Kabupaten Banjar, Kalimantan Selatan', 'publisher' => 'Journal of Indonesian Tourism, Hospitality and Recreation', 'description' => 'Pariwisata berkelanjutan dan pertumbuhan ekonomi.', 'url' => 'https://ejournal-social.upi.edu/jithor/article/view/881'],
                ],
                'conclusion' => 'Kehidupan ekonomi Lok Baintan dibangun dari sungai, keterampilan, dan kepercayaan. Melindungi lingkungan sungai adalah bagian dari melindungi keberlanjutan mata pencaharian masyarakat.',
            ],
        ];

        return compact('images', 'activities', 'gallery', 'destinations', 'credits', 'wetlandOrganisms', 'wetlandLessons');
    }
}
