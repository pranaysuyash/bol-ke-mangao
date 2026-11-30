FROM python:3.11-slim AS tts-build
RUN sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources && apt-get update && apt-get install -y --no-install-recommends cmake g++ make curl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir 'huggingface-hub==0.36.0'
ENV HF_HUB_DISABLE_XET=1
RUN python -c "from huggingface_hub import snapshot_download; snapshot_download('RL10x/tiny-voca-hindi', revision='e8acd1f7bd063c898f7c4bd9f6f939f256a22597', local_dir='/opt/tiny-voca', allow_patterns=['cpp/**','hindi_text/**','tts_hi_q8_0.gguf','LICENSE','NOTICE'])"
RUN mkdir -p /opt/ggml && curl -fsSL https://codeload.github.com/ggml-org/ggml/tar.gz/57e2c2ca2a7cae756b1c4dfafa0cdfef9051d234 | tar -xz -C /opt/ggml --strip-components=1
RUN cmake -S /opt/tiny-voca/cpp -B /opt/build -DFETCHCONTENT_SOURCE_DIR_GGML=/opt/ggml -DGGML_METAL=OFF -DGGML_OPENMP=OFF -DGGML_BLAS=OFF -DCMAKE_BUILD_TYPE=Release && cmake --build /opt/build --target tts_hi -j 2

FROM python:3.11-slim
RUN pip install --no-cache-dir 'av==16.1.0' 'numpy==2.4.1'
ARG TARGETARCH
RUN case "$TARGETARCH" in \
      arm64) platform=linux-arm64; engine_sha=088137b428c1be5cacb022a78a56f82815e5d60767002874afcc2ca7cf446074 ;; \
      amd64) platform=linux-x86_64; engine_sha=d3fabf298fed9da8db319c90fbce62c898930699d87c0468b20262860b337098 ;; \
      *) exit 1 ;; \
    esac && mkdir /opt/shruti && \
    python -c "from urllib.request import urlretrieve; urlretrieve('https://huggingface.co/Cactus-Compute/cactus/resolve/4e822c9036be2eb0e47ef556df32a818bb1572ef/releases/4.1.0/$platform/cactus', '/opt/shruti/cactus'); urlretrieve('https://huggingface.co/udgamlabs/Shruti/resolve/e5d9f8a8c8fa34c11e64fd0b7f6c6f7f96634efe/shruti.cact', '/opt/shruti/shruti.cact')" && \
    echo "$engine_sha  /opt/shruti/cactus" | sha256sum -c - && \
    echo "b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065  /opt/shruti/shruti.cact" | sha256sum -c - && \
    chmod 755 /opt/shruti/cactus
COPY --from=tts-build /opt/build/tts_hi /opt/tiny-voca/tts_hi
COPY --from=tts-build /opt/tiny-voca/tts_hi_q8_0.gguf /opt/tiny-voca/tts_hi_q8_0.gguf
COPY --from=tts-build /opt/tiny-voca/hindi_text /opt/tiny-voca/hindi_text
COPY --from=tts-build /opt/tiny-voca/LICENSE /opt/tiny-voca/LICENSE
COPY --from=tts-build /opt/tiny-voca/NOTICE /opt/tiny-voca/NOTICE
WORKDIR /app
COPY asr/service.py ./service.py
COPY asr/transcription.py ./transcription.py
RUN mkdir -p /var/lib/bol-ke-mangao && chown nobody /var/lib/bol-ke-mangao
USER nobody
EXPOSE 8001
CMD ["python", "-u", "service.py"]
