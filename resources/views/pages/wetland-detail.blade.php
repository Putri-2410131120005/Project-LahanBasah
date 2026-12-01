@extends('layouts.app')
@section('title', $lesson['title'])
@section('content')
    <div class="wetland-lesson-hero">
        <x-page-hero label="Pesona Lahan Basah" :title="$lesson['title']" :text="$lesson['intro']" :image="$lesson['image']" />
    </div>
    <div class="wetland-editorial">
        <div class="wetland-reading-grid">
            <article class="wetland-reading">
                <a class="button reading-back" href="{{ route('wetlands') }}">Kembali ke Pesona Lahan Basah</a>
                <div class="reading-accordion">
                    <details id="pengantar" class="reading-item ">
                        <summary>Pengantar materi</summary>
                        <div class="reading-body">
                            <p class="detail-lead">Materi ini mengajak kita melihat hubungan antara lingkungan lahan basah,
                                Sungai Martapura, dan kehidupan masyarakat Lok Baintan secara lebih dekat.</p>
                        </div>
                    </details>
                    @foreach ($lesson['sections'] as $section)
                        <details id="materi-{{ $loop->iteration }}" class="reading-item ">
                            <summary>{{ $section['title'] }}</summary>
                            <div class="reading-body">
                                <p>{{ $section['body'] }}</p>
                                @foreach ($section['additional'] ?? [] as $paragraph)
                                    <p>{{ $paragraph }}</p>
                                @endforeach
                            </div>
                        </details>
                    @endforeach
                    <details id="pelestarian" class="reading-item ">
                        <summary>Tantangan dan upaya pelestarian</summary>
                        <div class="reading-body">
                            <p>{{ $lesson['challenge'] }}</p>
                            <p>Langkah yang dapat dilakukan antara lain mengurangi sampah sekali pakai, menjaga tepian
                                sungai, mengikuti aturan keselamatan, menghormati ruang pedagang, dan mendukung wisata yang
                                manfaatnya dirasakan masyarakat setempat.</p>
                        </div>
                    </details>
                    <details id="kesimpulan" class="reading-item ">
                        <summary>Kesimpulan</summary>
                        <div class="reading-body">
                            <p>{{ $lesson['conclusion'] }}</p>
                        </div>
                    </details>
                    <details id="referensi" class="reading-item ">
                        <summary>Sumber dan Referensi</summary>
                        <div class="reading-body">
                            <p class="reference-note">Bacaan pendukung untuk memahami materi ini. Pilih judul sumber untuk
                                membuka publikasi aslinya.</p>
                            <ol class="reading-sources">
                                @foreach ($lesson['references'] as $reference)
                                    <li><a href="{{ $reference['url'] }}" target="_blank"
                                            rel="noopener noreferrer">{{ $reference['title'] }}</a>
                                        <p>{{ $reference['publisher'] }} · {{ $reference['description'] }}</p>
                                    </li>
                                @endforeach
                            </ol>
                        </div>
                    </details>
                </div>
                <div class="reading-highlights">
                    <section id="tahukah-kamu" class="reading-callout reading-insight">
                        <h2>Tahukah Kamu?</h2>
                        <p>{{ $lesson['insight'] }}</p>
                    </section>
                    <section id="kaitan-lok-baintan" class="reading-callout reading-connection">
                        <h2>Kaitannya dengan Kehidupan Masyarakat Lok Baintan</h2>
                        <p>{{ $lesson['connection'] }}</p>
                    </section>
                </div>
            </article>
        </div>
        <div class="reading-navigation" role="navigation" aria-label="Navigasi materi">
            @if ($previousLesson)
                <a class="reading-nav-button lesson-prev"
                    href="{{ route('wetlands.detail', $previousLesson['slug']) }}"><span class="reading-nav-arrow"
                        aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M19 12H5m7 7-7-7 7-7" />
                        </svg></span><span class="reading-nav-copy"><small>Materi
                            sebelumnya</small><strong>{{ $previousLesson['title'] }}</strong></span></a>
            @endif
            @if ($nextLesson)
                <a class="reading-nav-button lesson-next" href="{{ route('wetlands.detail', $nextLesson['slug']) }}"><span
                        class="reading-nav-copy"><small>Materi
                            selanjutnya</small><strong>{{ $nextLesson['title'] }}</strong></span><span
                        class="reading-nav-arrow" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24"
                            fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                            stroke-linejoin="round">
                            <path d="M5 12h14m-7-7 7 7-7 7" />
                        </svg></span></a>
            @endif
        </div>
    </div>
@endsection
