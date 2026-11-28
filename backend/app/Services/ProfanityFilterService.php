<?php

namespace App\Services;

class ProfanityFilterService
{
    /**
     * Common inappropriate words and transliterations in English, Hindi, and Marathi.
     * All entries are lowercased and matched against whole word boundaries to prevent
     * false positive matches on words like 'classic', 'passage', 'sheet', etc.
     */
    protected array $dictionary = [
        // English profanity & vulgarities
        'fuck', 'fucker', 'fucking', 'fucked', 'shit', 'shitty', 'bitch', 'asshole',
        'bastard', 'cunt', 'dick', 'pussy', 'whore', 'slut', 'cock', 'blowjob',
        'motherfucker', 'dumbass', 'jackass', 'bullshit', 'prick', 'twat', 'wanker',
        'scam', 'fraud', 'cheat', 'fake product', 'bogus',

        // Hindi vulgar terms & transliterations
        'chutiya', 'chutiye', 'choot', 'gaand', 'gand', 'gandu', 'bhosadi', 'bhosadike',
        'bhosdike', 'madarchod', 'mc', 'behenchod', 'bc', 'bhenchod', 'harami',
        'harambhada', 'kamina', 'kamine', 'lauda', 'loda', 'lodu', 'lund', 'randi',
        'saala', 'saali', 'tatti', 'suar', 'kutta',

        // Marathi abusive terms & transliterations
        'zavanya', 'zhavanya', 'aai ghalya', 'aaighalya', 'bhadva', 'bhadavya',
        'chavat', 'raand', 'lavdya', 'yedzava', 'yedzhava', 'bhikarchaot',
        'nalayak', 'bokya', 'shinala',
    ];

    /**
     * Checks if any of the provided strings contain prohibited words.
     */
    public function containsProfanity(string ...$texts): bool
    {
        return !empty($this->findProfanities(...$texts));
    }

    /**
     * Returns an array of detected abusive terms found in the input strings.
     */
    public function findProfanities(string ...$texts): array
    {
        $found = [];

        foreach ($texts as $text) {
            if (empty(trim($text))) {
                continue;
            }

            $cleanText = mb_strtolower($text, 'UTF-8');

            foreach ($this->dictionary as $badWord) {
                // Word boundary check that supports English and transliterated Roman script
                $pattern = '/(?<![a-zA-Z0-9])' . preg_quote($badWord, '/') . '(?![a-zA-Z0-9])/iu';

                if (preg_match($pattern, $cleanText)) {
                    $found[] = $badWord;
                }
            }
        }

        return array_values(array_unique($found));
    }

    /**
     * Masks detected profanities with asterisks while preserving surrounding text.
     */
    public function mask(string $text): string
    {
        $result = $text;

        foreach ($this->dictionary as $badWord) {
            $pattern = '/(?<![a-zA-Z0-9])(' . preg_quote($badWord, '/') . ')(?![a-zA-Z0-9])/iu';
            $result = preg_replace_callback($pattern, function ($matches) {
                $len = mb_strlen($matches[1]);
                return str_repeat('*', max($len, 3));
            }, $result);
        }

        return $result;
    }
}
