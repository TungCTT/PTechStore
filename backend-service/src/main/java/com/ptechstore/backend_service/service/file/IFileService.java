package com.ptechstore.backend_service.service.file;

import org.springframework.web.multipart.MultipartFile;

public interface IFileService {
    String uploadFile(MultipartFile file);
    String uploadFileWithKey(MultipartFile file, String key);
    void deleteFile(String key);
    String getResourceUrl(String key);
}

