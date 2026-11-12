package com.ptechstore.backend_service.service.file;

import com.ptechstore.backend_service.dto.response.FileS3Response;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface IFileS3Service {
    FileS3Response uploadFile(MultipartFile file, String name);
    List<FileS3Response> uploadMultipleFiles(List<MultipartFile> files);
    List<FileS3Response> getAllFiles();
    void deleteFile(String fileId);
}

