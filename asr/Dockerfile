FROM python:3.11-slim AS tts-build
RUN sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources && apt-get update && apt-get install -y --no-install-recommends cmake g++ make curl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir 'huggingface-hub==0.36.0'
ENV HF_HUB_DISABLE_XET=1
RUN python -c "from huggingface_hub import snapshot_download; snapshot_download('RL10x/tiny-voca-hindi', revision='e8acd1f7bd063c898f7c4bd9f6f939f256a22597', local_dir='/opt/tiny-voca', allow_patterns=['cpp/**','hindi_text/**','tts_hi_q8_0.gguf','LICENSE','NOTICE'])"
RUN mkdir -p /opt/ggml && curl -fsSL https://codeload.github.com/ggml-org/ggml/tar.gz/57e2c2ca2a7cae756b1c4dfafa0cdfef9051d234 | tar -xz -C /opt/ggml --strip-components=1
RUN cmake -S /opt/tiny-voca/cpp -B /opt/build -DFETCHCONTENT_SOURCE_DIR_GGML=/opt/ggml -DGGML_METAL=OFF -DGGML_OPENMP=OFF -DGGML_BLAS=OFF -DCMAKE_BUILD_TYPE=Release && cmake --build /opt/build --target tts_hi -j 2

FROM python:3.11-slim
RUN pip install --no-cache-dir 'faster-whisper==1.2.1' 'huggingface-hub==0.36.0'
ENV HF_HUB_DISABLE_XET=1
RUN python -c "from huggingface_hub import snapshot_download; snapshot_download('Systran/faster-whisper-base', revision='ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66', local_dir='/opt/whisper', allow_patterns=['model.bin','config.json','tokenizer.json','vocabulary.txt'])"
COPY --from=tts-build /opt/build/tts_hi /opt/tiny-voca/tts_hi
COPY --from=tts-build /opt/tiny-voca/tts_hi_q8_0.gguf /opt/tiny-voca/tts_hi_q8_0.gguf
COPY --from=tts-build /opt/tiny-voca/hindi_text /opt/tiny-voca/hindi_text
COPY --from=tts-build /opt/tiny-voca/LICENSE /opt/tiny-voca/LICENSE
COPY --from=tts-build /opt/tiny-voca/NOTICE /opt/tiny-voca/NOTICE
WORKDIR /app
COPY asr/service.py ./service.py
COPY asr/transcription.py ./transcription.py
USER nobody
EXPOSE 8001
CMD ["python", "-u", "service.py"]
