package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.response.FileS3Response;
import com.ptechstore.backend_service.service.file.IFileS3Service;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/files")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class FileS3Controller {
    IFileS3Service fileS3Service;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<FileS3Response> uploadFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "name", required = false) String name) {
        return ApiResponse.<FileS3Response>builder()
                .result(fileS3Service.uploadFile(file, name))
                .build();
    }

    @PostMapping(value = "/multiple", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<List<FileS3Response>> uploadMultipleFiles(
            @RequestParam("files") List<MultipartFile> files) {
        return ApiResponse.<List<FileS3Response>>builder()
                .result(fileS3Service.uploadMultipleFiles(files))
                .build();
    }

    @GetMapping
    public ApiResponse<List<FileS3Response>> getAllFiles() {
        return ApiResponse.<List<FileS3Response>>builder()
                .result(fileS3Service.getAllFiles())
                .build();
    }

    @DeleteMapping("/{fileId}")
    public ApiResponse<Void> deleteFile(@PathVariable String fileId) {
        fileS3Service.deleteFile(fileId);
        return ApiResponse.<Void>builder().build();
    }
}

