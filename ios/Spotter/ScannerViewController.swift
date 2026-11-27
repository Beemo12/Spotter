import UIKit
import AVFoundation

/// Full-screen camera that reads food barcodes (EAN-13, EAN-8, UPC-E) with Apple's built-in scanner.
final class ScannerViewController: UIViewController, AVCaptureMetadataOutputObjectsDelegate {
    var onResult: ((String?) -> Void)?
    private let session = AVCaptureSession()
    private var preview: AVCaptureVideoPreviewLayer?
    private var finished = false
    private var setupFailed = false

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        if let device = AVCaptureDevice.default(for: .video),
           let input = try? AVCaptureDeviceInput(device: device),
           session.canAddInput(input) {
            session.addInput(input)
            let output = AVCaptureMetadataOutput()
            if session.canAddOutput(output) {
                session.addOutput(output)
                output.setMetadataObjectsDelegate(self, queue: DispatchQueue.main)
                let wanted: [AVMetadataObject.ObjectType] = [.ean13, .ean8, .upce]
                output.metadataObjectTypes = wanted.filter { output.availableMetadataObjectTypes.contains($0) }
            } else {
                setupFailed = true
            }
        } else {
            setupFailed = true
        }

        let layer = AVCaptureVideoPreviewLayer(session: session)
        layer.videoGravity = .resizeAspectFill
        view.layer.addSublayer(layer)
        preview = layer

        let line = UIView()
        line.backgroundColor = .systemRed
        line.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(line)

        let label = UILabel()
        label.text = "Point the camera at the barcode"
        label.textColor = .white
        label.font = .systemFont(ofSize: 17, weight: .semibold)
        label.textAlignment = .center
        label.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(label)

        let cancel = UIButton(type: .system)
        cancel.setTitle("Cancel", for: .normal)
        cancel.setTitleColor(.white, for: .normal)
        cancel.titleLabel?.font = .systemFont(ofSize: 18, weight: .semibold)
        cancel.backgroundColor = UIColor(white: 0, alpha: 0.5)
        cancel.layer.cornerRadius = 12
        cancel.contentEdgeInsets = UIEdgeInsets(top: 10, left: 18, bottom: 10, right: 18)
        cancel.translatesAutoresizingMaskIntoConstraints = false
        cancel.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        view.addSubview(cancel)

        let guide = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            line.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 40),
            line.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -40),
            line.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            line.heightAnchor.constraint(equalToConstant: 2),
            label.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 20),
            label.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -20),
            label.bottomAnchor.constraint(equalTo: guide.bottomAnchor, constant: -40),
            cancel.leadingAnchor.constraint(equalTo: guide.leadingAnchor, constant: 16),
            cancel.topAnchor.constraint(equalTo: guide.topAnchor, constant: 12)
        ])

        if !setupFailed {
            DispatchQueue.global(qos: .userInitiated).async { [weak self] in self?.session.startRunning() }
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        preview?.frame = view.bounds
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if setupFailed { finish(nil) }
    }

    func metadataOutput(_ output: AVCaptureMetadataOutput, didOutput metadataObjects: [AVMetadataObject], from connection: AVCaptureConnection) {
        guard !finished,
              let obj = metadataObjects.first as? AVMetadataMachineReadableCodeObject,
              let value = obj.stringValue else { return }
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        finish(value)
    }

    @objc private func cancelTapped() { finish(nil) }

    private func finish(_ code: String?) {
        guard !finished else { return }
        finished = true
        if session.isRunning { session.stopRunning() }
        dismiss(animated: true) { [weak self] in self?.onResult?(code) }
    }
}
