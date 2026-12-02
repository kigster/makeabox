# frozen_string_literal: true

require 'rails_helper'

# A front that slopes back: BoxRequest's slope and front_height.
RSpec.describe BoxRequest do
  subject(:box) { described_class.new(params) }

  let(:params) do
    { 'width' => '4', 'height' => '3', 'depth' => '5', 'thickness' => '0.125', 'units' => 'in', 'slope' => '45', 'front_height' => '1' }
  end

  def errors_for(changes)
    described_class.new(params.merge(changes)).tap(&:valid?).errors
  end

  it { is_expected.to be_valid }
  it { is_expected.to be_sloped }

  it 'is upright when both slope fields are blank' do
    expect(described_class.new(params.merge('slope' => '', 'front_height' => ''))).not_to be_sloped
  end

  it 'starts the slope at the bottom with a front height of zero' do
    expect(errors_for('front_height' => '0', 'slope' => '60')).to be_empty
  end

  it 'refuses an angle that is flat, upright or not a number' do
    %w[0 90 steep].each do |slope|
      expect(errors_for('slope' => slope)).to eq ['Slope needs an angle above 0 and below 90 degrees.']
    end
  end

  it 'refuses a front height that is missing, negative or reaches the top' do
    expect(errors_for('front_height' => '')).to eq ['Front height needs a number, zero or more.']
    expect(errors_for('front_height' => '-1')).to eq ['Front height needs a number, zero or more.']
    expect(errors_for('front_height' => '3')).to eq ['Front height has to be lower than the height of the box.']
  end

  it 'refuses the lid with tabs along the back' do
    expect(errors_for('lid' => 'back')).to eq ['A sloped box cannot have the lid with tabs along the back.']
    expect(errors_for('lid' => 'plain')).to be_empty
  end

  it 'refuses a slope that runs deeper than the box' do
    expect(errors_for('slope' => '20')).to eq [
      'At 20° the slope runs 5.49 in back, deeper than the box. Make the slope steeper, the front taller, or the box deeper.'
    ]
  end

  it 'rounds the angle it names to two places' do
    expect(errors_for('slope' => '20.12345').first).to start_with 'At 20.12° the slope runs'
  end

  it 'rounds a tie the way the form does' do
    expect(errors_for('slope' => '2.675').first).to start_with 'At 2.67° the slope runs'
  end

  # The strips cut the sloped panel short at both ends; laser-cutter refuses a panel with nothing left.
  describe 'a slope that leaves nothing of the sloped panel' do
    let(:tight) { { 'height' => '3', 'depth' => '4', 'thickness' => '0.245', 'slope' => '45', 'front_height' => '2.75' } }

    it 'is refused, and a lower front is not' do
      expect(errors_for(tight)).to eq [
        'At 45° from a front of 2.75 in, nothing is left of the sloped panel in this material. Make the front lower.'
      ]
      expect(errors_for(tight.merge('front_height' => '2'))).to be_empty
    end

    it 'is what laser-cutter refuses too' do
      expect { Laser::Cutter::Sloped::Profile.new(depth: 4, height: 3, front_height: 2.75, slope: 45, thickness: 0.245) }
        .to raise_error(Laser::Cutter::InvalidOption, /no tilted panel/)
    end
  end

  it 'names a slope problem before a notch problem, as the form does' do
    expect(errors_for('slope' => '20', 'notch' => '2').first).to start_with 'At 20° the slope runs'
  end

  it 'counts the notches along the sloped panel, which can be the longest edge' do
    big = { 'width' => '10', 'height' => '10', 'depth' => '10', 'thickness' => '0.025', 'notch' => '' }
    expect(errors_for(big.merge('slope' => '', 'front_height' => ''))).to be_empty
    expect(errors_for(big.merge('slope' => '45', 'front_height' => '0')).first).to start_with 'That is 191 notches'
  end

  it 'names the angle in the file name' do
    expect(box.filename('svg')).to eq 'makeabox-4x3x5in-0.125t-45deg.svg'
  end

  it 'hands laser-cutter the slope and the front height' do
    config = box.configuration(File::NULL)
    expect([config[:slope], config[:front_height]]).to eq [45.0, 1.0]
  end

  it 'draws the box in both formats' do
    expect(box.render('svg')).to include('<svg')
    expect(box.render('pdf')).to start_with('%PDF-')
  end
end
