import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
    MAX_PHOTO_BYTES,
    MAX_PROFILE_PHOTOS,
    type Profile,
} from "../types/profile";
import { Alert } from "./Alert";
import { Button } from "./Button";

interface PhotoUploadProps {
    profile: Profile;
    disabled: boolean;
    onUpload: (file: File) => Promise<void>;
    onDelete: (url: string) => Promise<void>;
}

export function PhotoUpload({
    profile,
    disabled,
    onUpload,
    onDelete,
}: PhotoUploadProps) {
    const inputId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const operationInProgress = useRef(false);

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const [pending, setPending] = useState<string | null>(null);

    const isBusy = disabled || pending !== null;
    const atLimit = profile.photoUrls.length >= MAX_PROFILE_PHOTOS;

    useEffect(() => {
        if (!previewUrl) return;

        return () => {
            if (typeof URL.revokeObjectURL === "function") {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    function chooseFile(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0] ?? null;

        setFileError(null);
        setSelectedFile(null);
        setPreviewUrl(null);

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setFileError("Choose an image file.");
            event.target.value = "";
            return;
        }

        if (file.size === 0) {
            setFileError("Choose a photo that is not empty.");
            event.target.value = "";
            return;
        }

        if (file.size > MAX_PHOTO_BYTES) {
            setFileError("Photos must be 10 MB or smaller.");
            event.target.value = "";
            return;
        }

        setSelectedFile(file);

        if (typeof URL.createObjectURL === "function") {
            setPreviewUrl(URL.createObjectURL(file));
        }
    }

    async function uploadPhoto() {
        if (
            !selectedFile ||
            isBusy ||
            atLimit ||
            operationInProgress.current
        ) {
            return;
        }

        operationInProgress.current = true;
        setPending("upload");
        setFileError(null);

        try {
            await onUpload(selectedFile);

            setSelectedFile(null);
            setPreviewUrl(null);

            if (inputRef.current) {
                inputRef.current.value = "";
            }
        } catch {
            // The page shows the error. Keep the file available for retry.
        } finally {
            operationInProgress.current = false;
            setPending(null);
        }
    }

    async function deletePhoto(url: string) {
        if (isBusy || operationInProgress.current) return;

        operationInProgress.current = true;
        setPending(url);

        try {
            await onDelete(url);
        } catch {
            // The page shows the error and keeps the saved profile.
        } finally {
            operationInProgress.current = false;
            setPending(null);
        }
    }

    return (
        <section className="photo-upload" aria-busy={pending !== null}>
            <div className="profile-section-heading">
                <span>Saved photos</span>

                <span className="profile-muted">
                    {profile.photoUrls.length} / {MAX_PROFILE_PHOTOS} photos
                </span>
            </div>

            <p className="profile-muted" id={`${inputId}-hint`}>
                Images up to 10 MB each. The first photo is your main photo.
                Add at least one photo to complete your profile.
            </p>

            {profile.photoUrls.length === 0 && (
                <Alert tone="info">
                    Your profile needs at least one photo to be complete.
                </Alert>
            )}

            {profile.photoUrls.length > 0 && (
                <ol className="photo-grid" aria-label="Saved profile photos">
                    {profile.photoUrls.map((url, index) => (
                        <li className="photo-tile" key={url}>
                            <img
                                src={url}
                                alt={`Profile photo ${index + 1}`}
                            />

                            <span className="photo-tile__label">
                                {index === 0 ? "Main photo" : `Photo ${index + 1}`}
                            </span>

                            <Button
                                variant="secondary"
                                disabled={isBusy}
                                aria-label={`Remove photo ${index + 1}`}
                                onClick={() => void deletePhoto(url)}
                            >
                                {pending === url ? "Removing…" : "Remove"}
                            </Button>
                        </li>
                    ))}
                </ol>
            )}

            {atLimit ? (
                <p className="profile-muted">
                    You have reached the {MAX_PROFILE_PHOTOS}-photo limit.
                    Remove a photo before adding another.
                </p>
            ) : (
                <div className="photo-picker">
                    <div className="field">
                        <label htmlFor={inputId}>Choose a photo</label>

                        <input
                            id={inputId}
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            disabled={isBusy}
                            onChange={chooseFile}
                            aria-invalid={fileError !== null}
                            aria-describedby={[
                                `${inputId}-hint`,
                                fileError ? `${inputId}-error` : null,
                            ]
                                .filter(Boolean)
                                .join(" ")}
                        />

                        {fileError && (
                            <span
                                className="field__error"
                                id={`${inputId}-error`}
                                role="alert"
                            >
                                {fileError}
                            </span>
                        )}
                    </div>

                    {selectedFile && (
                        <div className="photo-selection">
                            {previewUrl && (
                                <img
                                    className="photo-selection__preview"
                                    src={previewUrl}
                                    alt="Selected photo preview"
                                />
                            )}

                            <p className="profile-muted">
                                Selected: {selectedFile.name}
                            </p>
                        </div>
                    )}

                    <Button
                        disabled={isBusy || !selectedFile}
                        onClick={() => void uploadPhoto()}
                    >
                        {pending === "upload" ? "Uploading…" : "Upload photo"}
                    </Button>
                </div>
            )}

            {pending && (
                <p className="profile-muted" role="status">
                    {pending === "upload"
                        ? "Uploading photo…"
                        : "Removing photo…"}
                </p>
            )}
        </section>
    );
}