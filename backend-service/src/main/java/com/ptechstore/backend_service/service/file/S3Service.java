package com.ptechstore.backend_service.service.file;

import com.amazonaws.services.s3.AmazonS3Client;
import com.amazonaws.services.s3.model.ObjectMetadata;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class S3Service implements IFileService {
    AmazonS3Client awsS3Client;

    @NonFinal
    @Value("${aws.s3.bucket-name:ptech-s3}")
    String bucketName;

    @Override
    public String uploadFile(MultipartFile file) {
        String key = generateKey(file);
        return uploadFileWithKey(file, key);
    }

    @Override
    public String uploadFileWithKey(MultipartFile file, String key) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.FILE_EMPTY);
        }

        var metadata = new ObjectMetadata();
        metadata.setContentLength(file.getSize());
        metadata.setContentType(resolveContentType(file));
        metadata.setContentDisposition("inline");

        try {
            awsS3Client.putObject(bucketName, key, file.getInputStream(), metadata);
        } catch (IOException e) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }

        return awsS3Client.getResourceUrl(bucketName, key);
    }

    private String resolveContentType(MultipartFile file) {
        String contentType = file.getContentType();
        String ext = StringUtils.getFilenameExtension(file.getOriginalFilename());
        if (ext != null) {
            switch (ext.toLowerCase()) {
                case "jpg", "jpeg", "jfif" -> { return "image/jpeg"; }
                case "png" -> { return "image/png"; }
                case "gif" -> { return "image/gif"; }
                case "webp" -> { return "image/webp"; }
                case "svg" -> { return "image/svg+xml"; }
                case "mp4" -> { return "video/mp4"; }
                case "pdf" -> { return "application/pdf"; }
            }
        }
        return StringUtils.hasText(contentType) ? contentType : "application/octet-stream";
    }

    @Override
    public void deleteFile(String key) {
        if (StringUtils.hasText(key)) {
            awsS3Client.deleteObject(bucketName, key);
        }
    }

    @Override
    public String getResourceUrl(String key) {
        return awsS3Client.getResourceUrl(bucketName, key);
    }

    public String generateKey(MultipartFile file) {
        String ext = StringUtils.getFilenameExtension(file.getOriginalFilename());
        return StringUtils.hasText(ext)
                ? UUID.randomUUID() + "." + ext
                : UUID.randomUUID().toString();
    }
}

